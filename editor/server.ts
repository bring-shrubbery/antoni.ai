// The editor's file API, mounted on the dev server only. It rewrites
// content/profile.json, saves uploads into data/media/, and moves media that
// nothing refers to any more into data/.trash/ rather than deleting it.
import type { IncomingMessage, ServerResponse } from "node:http";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { dirname, join, parse } from "node:path";
// Imported up front: this module is loaded with the Astro config, and a
// dynamic import() made later, while handling a request, would fail.
import sharp from "sharp";

type Next = (err?: unknown) => void;

const CONTENT = "content/profile.json";
const MEDIA = "data/media";
const MEDIA_NAME = /^[\w.-]+\.(jpe?g|png|webp|avif|gif|mp4|webm|mov)$/i;
// Formats the build can't read are converted to JPEG on upload.
const CONVERTIBLE = new Set([".tif", ".tiff", ".heic", ".heif"]);
// Originals are kept, but nothing needs to be stored bigger than this.
const MAX_EDGE = 3200;
const RESIZABLE: Record<string, "jpeg" | "png" | "webp" | "avif"> = { ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".webp": "webp", ".avif": "avif" };
const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif",
  ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime",
};

class Refused extends Error {}

const body = async (req: IncomingMessage) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
};

const send = (res: ServerResponse, status: number, data: unknown) => {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(data));
};

// A name that can't collide with a file already there: shot.png, shot-2.png...
const freeName = (dir: string, name: string) => {
  const { name: stem, ext } = parse(name);
  let candidate = name;
  for (let n = 2; existsSync(join(dir, candidate)); n++) candidate = `${stem}-${n}${ext}`;
  return candidate;
};

/** Every data/media filename the content refers to. */
const referenced = (content: any) => {
  const files = new Set<string>();
  if (content?.general?.profilePhoto) files.add(content.general.profilePhoto);
  for (const section of Object.values(content ?? {})) {
    for (const item of (section as any)?.items ?? []) for (const ref of item?.attachments ?? []) files.add(ref.file);
  }
  return files;
};

/** Tells the dev server a file changed, so the page reloads with it. */
export type Touched = (event: "add" | "change" | "unlink", file: string) => void;

export function editorApi(root: string, touched: Touched) {
  const at = (path: string) => join(root, path);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");

  // Each removal goes to data/.trash/<session>/<original path>, so restoring
  // one is a matter of moving it back.
  const trash = async (file: string) => {
    if (!MEDIA_NAME.test(file)) throw new Refused(`Can't remove ${file}`);
    const path = join(MEDIA, file);
    if (!existsSync(at(path))) return;
    const target = at(join("data/.trash", stamp, path));
    await mkdir(dirname(target), { recursive: true });
    await rename(at(path), join(dirname(target), freeName(dirname(target), file)));
    touched("unlink", at(path));
  };

  const routes: Record<string, (req: IncomingMessage, url: URL, res: ServerResponse) => Promise<unknown>> = {
    "GET /content": async () => JSON.parse(await readFile(at(CONTENT), "utf8")),

    "GET /media": async () =>
      (await readdir(at(MEDIA))).filter((name) => MEDIA_NAME.test(name)).sort((a, b) => a.localeCompare(b)),

    // The original file, for the editor's thumbnails.
    "GET /file": async (_req, url, res) => {
      const name = url.searchParams.get("name") ?? "";
      if (!MEDIA_NAME.test(name) || !existsSync(at(join(MEDIA, name)))) throw new Refused(`No ${name} in ${MEDIA}`);
      res.setHeader("content-type", TYPES[parse(name).ext.toLowerCase()] ?? "application/octet-stream");
      res.end(await readFile(at(join(MEDIA, name))));
      return undefined;
    },

    // Writes the content, then moves the given media to the trash, skipping
    // any that the content still uses. Sent without content to clear away
    // uploads that were discarded.
    "POST /save": async (req) => {
      const { content, trash: files = [] } = JSON.parse(String(await body(req))) as { content?: unknown; trash?: string[] };
      if (content) {
        await writeFile(at(CONTENT), `${JSON.stringify(content, null, 2)}\n`);
        touched("change", at(CONTENT));
      }
      const used = referenced(content ?? JSON.parse(await readFile(at(CONTENT), "utf8")));
      for (const file of files) if (!used.has(file)) await trash(file);
      return { ok: true };
    },

    "POST /upload": async (req, url) => {
      let data = await body(req);
      const original = (url.searchParams.get("name") ?? "media.jpg").split(/[\\/]/).pop()!;
      let { name, ext } = parse(original.replace(/[^\w.-]+/g, "-"));
      ext = ext.toLowerCase();
      if (CONVERTIBLE.has(ext)) {
        data = await sharp(data).rotate().jpeg({ quality: 92 }).toBuffer();
        ext = ".jpg";
      } else if (!MEDIA_NAME.test(`x${ext}`)) {
        throw new Refused(`${original} isn't an image or video the site can use`);
      }
      const format = RESIZABLE[ext];
      if (format) {
        const { width = 0, height = 0 } = await sharp(data).metadata();
        if (Math.max(width, height) > MAX_EDGE) {
          data = await sharp(data).rotate().resize(MAX_EDGE, MAX_EDGE, { fit: "inside" }).toFormat(format).toBuffer();
        }
      }
      await mkdir(at(MEDIA), { recursive: true });
      const file = freeName(at(MEDIA), `${name || "media"}${ext}`);
      await writeFile(at(join(MEDIA, file)), data);
      touched("add", at(join(MEDIA, file)));
      return { file };
    },
  };

  return async (req: IncomingMessage, res: ServerResponse, next: Next) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const route = routes[`${req.method} ${url.pathname}`];
    if (!route) return next();
    try {
      const result = await route(req, url, res);
      if (!res.writableEnded) send(res, 200, result);
    } catch (error) {
      send(res, error instanceof Refused ? 400 : 500, { error: String((error as Error).message ?? error) });
    }
  };
}
