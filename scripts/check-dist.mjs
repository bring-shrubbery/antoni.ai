// Fails the build if any of the dev-only content editor made it into the
// production output: the toolbar app or its file API. Run by `pnpm build`.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const MARKERS = ["__edit", "content-editor"];
const TEXT = /\.(html|js|mjs|css|json|txt|xml|md)$/;

async function* files(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else if (TEXT.test(entry.name)) yield path;
  }
}

const found = [];
for await (const path of files("dist")) {
  const text = await readFile(path, "utf8");
  for (const marker of MARKERS) if (text.includes(marker)) found.push(`${path}: ${marker}`);
}

if (found.length) {
  console.error("check-dist: dev-only editing code is in the production build:");
  for (const line of found) console.error(`  ${line}`);
  process.exit(1);
}
console.log("check-dist: no dev-only editing code in dist/");
