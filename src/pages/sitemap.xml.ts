import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site!.href}</loc><changefreq>monthly</changefreq><priority>1</priority></url>
</urlset>
`,
    { headers: { "content-type": "application/xml" } },
  );
