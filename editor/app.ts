// The dev toolbar's "Edit content" app. It loads content/profile.json through
// the dev server's /__edit API, edits it in the panel (general details, then
// each CV section's items: fields, order, media), and Save writes it back;
// the page then reloads to show it. Uploads go straight into data/media/,
// and media nothing uses any more are moved to data/.trash/ on save.
import { defineToolbarApp } from "astro/toolbar";
import { FIELDS, SECTIONS, type Item, type MediaRef, type Profile, type SectionKey } from "../src/data/profile";

type Child = Node | string | false | null | undefined;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value as EventListener);
    else if (key === "class") el.className = String(value);
    else if (key in el) (el as any)[key] = value;
    else el.setAttribute(key, value === true ? "" : String(value));
  }
  el.append(...(children.filter((c) => c !== false && c != null) as (Node | string)[]));
  return el;
}

async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/__edit/${path}`, init);
  const data = await res.json().catch(() => ({ error: res.statusText }));
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data as T;
}
const post = <T = unknown>(path: string, data: unknown) =>
  api<T>(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
const upload = (file: File) =>
  api<{ file: string }>(`upload?name=${encodeURIComponent(file.name)}`, { method: "POST", body: file });

const fileUrl = (name: string) => `/__edit/file?name=${encodeURIComponent(name)}`;
const isVideo = (name: string) => /\.(mp4|webm|mov)$/i.test(name);
const isMedia = (file: File) =>
  /^(image|video)\//.test(file.type) || /\.(jpe?g|png|webp|avif|gif|tiff?|heic|heif|mp4|webm|mov)$/i.test(file.name);
const newId = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);

const TITLES: Record<"general" | SectionKey, string> = {
  general: "General",
  contact: "Contact",
  workExperience: "Work experience",
  education: "Education",
  projects: "Projects",
  volunteering: "Volunteering",
  certifications: "Certifications",
};

export default defineToolbarApp({
  init(canvas, app) {
    const style = h("style");
    style.textContent = CSS;
    const body = h("div", { class: "body" });
    const message = h("span", { class: "status" });
    const sectionPicker = h("select", { onchange: () => { view = sectionPicker.value as typeof view; render(); } });
    const saveButton = h("button", { type: "button", class: "primary", onclick: () => save() }, "Save");
    const discardButton = h("button", { type: "button", onclick: () => discard() }, "Discard");
    const panel = h("aside", { class: "panel", hidden: true },
      h("header", {}, h("strong", {}, "Edit content"), sectionPicker,
        h("button", { type: "button", class: "close", "aria-label": "Close", onclick: () => app.toggleState({ state: false }) }, "×")),
      body,
      h("footer", {}, message, h("div", { class: "actions" }, discardButton, saveButton)),
    );
    // Keys typed here mustn't reach the page, where arrows move the lightbox.
    panel.addEventListener("keydown", (event) => event.stopPropagation());
    canvas.append(style, panel);

    for (const key of ["general", ...SECTIONS] as const) sectionPicker.append(h("option", { value: key }, TITLES[key]));

    let draft: Profile;
    let savedText = "";
    let view: "general" | SectionKey = "general";
    /** Expanded items, by id. */
    const open = new Set<string>();
    /** Media uploaded in this session, and media taken out of the content:
        on save, those nothing refers to any more go to the trash. */
    const uploads = new Set<string>();
    const dropped = new Set<string>();

    const dirty = () => JSON.stringify(draft) !== savedText;
    const status = (text: string, error = false) => {
      message.textContent = text;
      message.classList.toggle("error", error);
    };
    const changed = () => {
      const value = dirty();
      panel.classList.toggle("unsaved", value);
      status(value ? "Unsaved changes" : "");
    };
    const busy = async (task: () => Promise<void>) => {
      panel.classList.add("busy");
      try {
        await task();
      } catch (error) {
        status((error as Error).message, true);
      } finally {
        panel.classList.remove("busy");
      }
    };
    addEventListener("beforeunload", (event) => {
      if (draft && dirty()) event.preventDefault();
    });

    const save = () =>
      busy(async () => {
        await post("save", { content: draft, trash: [...dropped, ...uploads] });
        savedText = JSON.stringify(draft);
        uploads.clear();
        dropped.clear();
        changed();
        status("Saved. Reloading…");
        setTimeout(() => location.reload(), 800);
      });

    const discard = () =>
      busy(async () => {
        // Uploads that never made it into saved content are cleared away.
        if (uploads.size) await post("save", { trash: [...uploads] });
        uploads.clear();
        dropped.clear();
        await load();
        status("Discarded changes");
      });

    const load = async () => {
      draft = await api<Profile>("content");
      savedText = JSON.stringify(draft);
      render();
      changed();
    };

    // ---- Fields ----

    /** A text input bound to obj[key]; empty optional fields are removed. */
    const textField = (label: string, obj: Record<string, unknown>, key: string, opts: { multiline?: boolean; required?: boolean; onInput?: () => void } = {}) => {
      const props = {
        value: (obj[key] as string | null | undefined) ?? "",
        oninput: (event: Event) => {
          const value = (event.target as HTMLInputElement).value;
          if (value || opts.required) obj[key] = value;
          else delete obj[key];
          opts.onInput?.();
          changed();
        },
      };
      const input = opts.multiline ? h("textarea", { ...props, rows: 5 }) : h("input", { ...props, type: "text" });
      return h("label", {}, label, input);
    };

    const flagField = (label: string, obj: Record<string, unknown>, key: string) =>
      h("label", { class: "check" },
        h("input", { type: "checkbox", checked: Boolean(obj[key]), onchange: (event: Event) => {
          if ((event.target as HTMLInputElement).checked) obj[key] = true;
          else delete obj[key];
          changed();
        } }),
        label);

    const thumb = (name: string) =>
      isVideo(name) ? h("video", { src: fileUrl(name), muted: true, playsInline: true }) : h("img", { src: fileUrl(name), alt: "" });

    /** Up/down/remove controls shared by every list. */
    const controls = <T>(list: T[], index: number, onRemove?: (item: T) => void, labels = ["↑", "↓"]) =>
      h("span", { class: "controls" },
        h("button", { type: "button", title: "Move earlier", disabled: index === 0, onclick: () => { list.splice(index - 1, 0, ...list.splice(index, 1)); render(); changed(); } }, labels[0]),
        h("button", { type: "button", title: "Move later", disabled: index === list.length - 1, onclick: () => { list.splice(index + 1, 0, ...list.splice(index, 1)); render(); changed(); } }, labels[1]),
        h("button", { type: "button", class: "danger", title: "Remove", onclick: () => { const [item] = list.splice(index, 1); onRemove?.(item); render(); changed(); } }, "×"),
      );

    const mediaField = (label: string, item: Item) => {
      const refs: MediaRef[] = (item.attachments ??= []);
      const add = (files: File[]) =>
        busy(async () => {
          for (const file of files.filter(isMedia)) {
            const { file: name } = await upload(file);
            uploads.add(name);
            refs.push({ file: name });
          }
          render();
          changed();
        });
      const picker = h("input", { type: "file", accept: "image/*,video/*", multiple: true, hidden: true,
        onchange: () => { add([...picker.files!]); picker.value = ""; } });
      const zone = h("div", { class: "media" },
        ...refs.map((ref, index) =>
          h("figure", {}, thumb(ref.file), h("figcaption", { title: ref.file }, ref.file),
            controls(refs, index, (gone) => dropped.add(gone.file), ["←", "→"]))),
        h("button", { type: "button", class: "add-media", onclick: () => picker.click() }, "+ Add image or video"),
        picker,
      );
      zone.addEventListener("dragover", (event) => { event.preventDefault(); zone.classList.add("drop"); });
      zone.addEventListener("dragleave", () => zone.classList.remove("drop"));
      zone.addEventListener("drop", (event) => {
        event.preventDefault();
        zone.classList.remove("drop");
        add([...(event.dataTransfer?.files ?? [])]);
      });
      return h("div", { class: "field" }, h("span", { class: "label" }, label), zone);
    };

    // ---- Views ----

    const general = () => {
      const g = draft.general;
      const photoPicker = h("input", { type: "file", accept: "image/*", hidden: true, onchange: () => busy(async () => {
        const file = photoPicker.files?.[0];
        photoPicker.value = "";
        if (!file) return;
        const { file: name } = await upload(file);
        uploads.add(name);
        dropped.add(g.profilePhoto);
        g.profilePhoto = name;
        render();
        changed();
      }) });
      const websites = h("ol", { class: "list" },
        ...g.websites.map((site, index) =>
          h("li", {}, h("div", { class: "pair" }, textField("Label", site as any, "label", { required: true }), textField("Link", site as any, "url", { required: true })),
            controls(g.websites, index))));
      return [
        h("div", { class: "photo" }, h("img", { src: fileUrl(g.profilePhoto), alt: "" }),
          h("button", { type: "button", onclick: () => photoPicker.click() }, "Replace photo"), photoPicker),
        textField("Name", g, "displayName", { required: true }),
        textField("Byline", g, "byline", { required: true }),
        textField("About (Markdown)", g, "about", { multiline: true, required: true }),
        h("div", { class: "field" }, h("span", { class: "label" }, "Links"), websites,
          h("button", { type: "button", onclick: () => { g.websites.push({ id: newId(), label: "", url: "" }); render(); changed(); } }, "+ Add link")),
      ];
    };

    const section = (key: SectionKey) => {
      const sec = draft[key] as { name: string; items: Item[] };
      const fields = FIELDS[key];
      const titleOf = (item: Item) =>
        (key === "contact" ? (item as any).platform : item.heading) || "Untitled";
      const subOf = (item: Item) => (key === "contact" ? (item as any).handle : item.year) ?? "";

      const items = h("ol", { class: "items" },
        ...sec.items.map((item, index) => {
          const expanded = open.has(item.id);
          const title = h("span", { class: "title" }, titleOf(item));
          const sub = h("span", { class: "sub" }, subOf(item));
          const refresh = () => { title.textContent = titleOf(item); sub.textContent = subOf(item); };
          return h("li", { class: expanded ? "open" : "" },
            h("div", { class: "item-head" },
              h("button", { type: "button", class: "toggle", onclick: () => { expanded ? open.delete(item.id) : open.add(item.id); render(); } },
                h("span", { class: "chevron" }, expanded ? "▾" : "▸"), title, sub),
              controls(sec.items, index, (gone) => gone.attachments?.forEach((ref) => dropped.add(ref.file)))),
            expanded && h("div", { class: "item-body" },
              ...fields.map((field) =>
                field.kind === "flag" ? flagField(field.label, item, field.key)
                : field.kind === "media" ? mediaField(field.label, item)
                : textField(field.kind === "markdown" ? `${field.label} (Markdown)` : field.label, item, field.key, {
                    multiline: field.kind === "markdown",
                    required: field.key === "heading" || field.key === "platform",
                    onInput: refresh,
                  }))),
          );
        }));

      const addItem = () => {
        const item: Item = key === "contact"
          ? ({ id: newId(), platform: "", handle: "", url: "" } as unknown as Item)
          : { id: newId(), heading: "", year: "" };
        // Newest first, like the rest of the CV.
        sec.items.unshift(item);
        open.add(item.id);
        render();
        changed();
      };

      return [
        textField("Section title", sec as any, "name", { required: true }),
        h("button", { type: "button", onclick: addItem }, `+ Add to ${TITLES[key].toLowerCase()}`),
        items,
      ];
    };

    const render = () => {
      const scroll = body.scrollTop;
      body.replaceChildren(...(view === "general" ? general() : section(view)));
      body.scrollTop = scroll;
    };

    let started = false;
    app.onToggled(({ state }) => {
      panel.hidden = !state;
      if (!state || started) return;
      started = true;
      busy(load);
    });
  },
});

const CSS = `
  .panel {
    position: fixed;
    top: 12px;
    left: 12px;
    bottom: 76px;
    width: min(460px, calc(100vw - 24px));
    display: flex;
    flex-direction: column;
    z-index: 2000000000;
    background: #fcfcfc;
    color: #161616;
    border: 1px solid #a3a3a3;
    box-shadow: 0 8px 32px rgb(0 0 0 / 0.12);
    font: 12px/1.5 "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace;
    text-transform: none;
  }
  .panel[hidden] { display: none; }
  .panel.busy { cursor: progress; }
  .panel.busy .body, .panel.busy .actions { pointer-events: none; opacity: 0.6; }
  header, footer { display: flex; align-items: center; gap: 8px; padding: 10px 12px; }
  header { border-bottom: 1px solid #e2e2e2; }
  header select { flex: 1; }
  footer { border-top: 1px solid #e2e2e2; justify-content: space-between; }
  .body { flex: 1; overflow: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .body > * { flex: none; }
  .status { color: #6b6b6b; }
  .status.error { color: #b42318; }
  .unsaved .primary { outline: 2px solid #161616; outline-offset: 1px; }
  .actions { display: flex; gap: 6px; flex: none; }
  label, .field { display: grid; gap: 2px; color: #6b6b6b; }
  label.check { display: flex; align-items: center; gap: 6px; color: #161616; }
  input, textarea, button, select { font: inherit; color: #161616; }
  input[type="text"], textarea, select {
    width: 100%; box-sizing: border-box; padding: 4px 6px; border: 1px solid #c9c9c9; background: #fff;
  }
  textarea { resize: vertical; }
  button { padding: 4px 10px; border: 1px solid #c9c9c9; background: #fff; cursor: pointer; justify-self: start; }
  button:disabled { opacity: 0.4; cursor: default; }
  button.primary { background: #161616; border-color: #161616; color: #fcfcfc; }
  button.danger { color: #b42318; }
  .close { border: 0; background: none; font-size: 16px; padding: 0 4px; }
  .controls { display: flex; gap: 2px; flex: none; }
  .controls button { padding: 0 6px; }
  .photo { display: flex; align-items: center; gap: 12px; }
  .photo img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; }
  .list, .items { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .list li { display: flex; gap: 6px; align-items: end; }
  .pair { flex: 1; display: grid; grid-template-columns: 1fr 2fr; gap: 6px; }
  .items li { border: 1px solid #e2e2e2; background: #fff; }
  .items li.open { border-color: #a3a3a3; }
  .item-head { display: flex; align-items: center; gap: 6px; padding: 4px 6px; }
  .toggle { flex: 1; min-width: 0; display: flex; gap: 6px; align-items: baseline; border: 0; background: none; padding: 2px 0; text-align: left; }
  .chevron { color: #6b6b6b; }
  .title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { color: #6b6b6b; white-space: nowrap; margin-left: auto; }
  .item-body { display: grid; gap: 8px; padding: 8px 10px 10px; border-top: 1px solid #e2e2e2; }
  .media { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 6px; padding: 6px; border: 1px dashed #c9c9c9; }
  .media.drop { border-color: #161616; background: #f2f2f2; }
  .media figure { margin: 0; display: grid; gap: 2px; }
  .media img, .media video { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: #eee; display: block; }
  .media figcaption { color: #6b6b6b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .add-media { align-self: center; justify-self: stretch; }
`;
