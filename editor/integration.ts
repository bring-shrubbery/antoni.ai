// The content editor: a dev toolbar app and the file API behind it. Both are
// set up only by `astro dev`, so a production build contains neither.
import type { AstroIntegration } from "astro";
import { fileURLToPath } from "node:url";
import { editorApi } from "./server";

const pencil = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13 7 4 4"/></svg>`;

export default function editor(): AstroIntegration {
  return {
    name: "content-editor",
    hooks: {
      "astro:config:setup": ({ command, addDevToolbarApp }) => {
        if (command !== "dev") return;
        addDevToolbarApp({ id: "content-editor", name: "Edit content", icon: pencil, entrypoint: new URL("./app.ts", import.meta.url) });
      },
      "astro:server:setup": ({ server }) => {
        // Report each write straight away rather than waiting on the file
        // watcher, so the reload that follows a save already sees it.
        const root = fileURLToPath(new URL("..", import.meta.url));
        server.middlewares.use("/__edit", editorApi(root, (event, file) => server.watcher.emit(event, file)));
      },
    },
  };
}
