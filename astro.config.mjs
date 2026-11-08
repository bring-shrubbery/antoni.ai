// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import editor from "./editor/integration.ts";

// https://astro.build/config
export default defineConfig({
  site: "https://antoni.cv",
  // The Markdown version of the CV used to live here.
  redirects: { "/api/markdown": "/cv.md" },
  // The content editor exists only on the dev server; see editor/.
  integrations: [react(), editor()],
  vite: { plugins: [tailwindcss()] },
});
