// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://antoni.cv",
  // The Markdown version of the CV used to live here.
  redirects: { "/api/markdown": "/cv.md" },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
