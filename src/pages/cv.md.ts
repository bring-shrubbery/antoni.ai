// The CV as one Markdown document, for readers that prefer plain text.
import type { APIRoute } from "astro";
import { content, type Item } from "../data/profile";

const entries = (title: string, items: Item[], meta: (item: Item) => string | undefined) =>
  `## ${title}\n\n${items
    .map((item) => {
      const header = `### ${item.heading}${item.year ? ` (${item.year})` : ""}`;
      return [header, meta(item), item.description?.replaceAll("\\\n\\", "\n")].filter(Boolean).join("\n\n");
    })
    .join("\n\n")}`;

const place = (item: Item) => (item.location ? `> 📍 ${item.location}` : undefined);
const link = (item: Item) => (item.url ? `> [${item.url.replace(/^https?:\/\//, "")}](${item.url})` : undefined);

export const GET: APIRoute = ({ site }) => {
  const { general, contact } = content;
  const body = [
    `# ${general.displayName}\n> ${general.byline}\n> [${site!.host}](${site!.href})\n\n## About\n\n${general.about.replaceAll("\\\n\\", "\n")}`,
    `## Contact\n\n${contact.items.map((c) => `- ${c.platform.padEnd(8)} [${c.handle}](${c.url})`).join("\n")}`,
    entries("Work Experience", content.workExperience.items, place),
    entries("Education", content.education.items, place),
    entries("Projects", content.projects.items, link),
    entries("Volunteering", content.volunteering.items, place),
    entries("Certifications", content.certifications.items, link),
  ].join("\n\n");

  return new Response(`${body}\n`, { headers: { "content-type": "text/markdown; charset=utf-8" } });
};
