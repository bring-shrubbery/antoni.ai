// The CV, kept in content/profile.json so the dev-only editor (editor/) can
// rewrite it. Media are referenced by filename and live in data/media/; they
// are resized and converted during the build.
import profile from "../../content/profile.json";

/** An image or video in data/media/, by filename. */
export interface MediaRef {
  file: string;
}

export interface Website {
  id: string;
  label: string;
  url: string;
}

export interface General {
  profilePhoto: string;
  displayName: string;
  byline: string;
  /** Markdown. */
  about: string;
  websites: Website[];
  [key: string]: unknown;
}

export interface Item {
  id: string;
  heading: string;
  year?: string;
  url?: string | null;
  location?: string;
  /** Markdown. */
  description?: string;
  /** Projects only: shown when the favourites filter is on. */
  fav?: boolean;
  attachments?: MediaRef[];
  [key: string]: unknown;
}

export interface ContactItem {
  id: string;
  platform: string;
  handle: string;
  url: string;
}

export interface Section<T> {
  name: string;
  items: T[];
}

export interface Profile {
  general: General;
  contact: Section<ContactItem>;
  workExperience: Section<Item>;
  education: Section<Item>;
  projects: Section<Item>;
  volunteering: Section<Item>;
  certifications: Section<Item>;
}

export const SECTIONS = ["contact", "workExperience", "education", "projects", "volunteering", "certifications"] as const;
export type SectionKey = (typeof SECTIONS)[number];

/** The fields the editor shows for each section's items, in order. Fields
    not listed here are kept as they are. */
export const FIELDS: Record<SectionKey, { key: string; label: string; kind: "text" | "markdown" | "url" | "flag" | "media" }[]> = {
  contact: [
    { key: "platform", label: "Platform", kind: "text" },
    { key: "handle", label: "Handle", kind: "text" },
    { key: "url", label: "Link", kind: "url" },
  ],
  workExperience: [
    { key: "heading", label: "Heading", kind: "text" },
    { key: "year", label: "Years", kind: "text" },
    { key: "location", label: "Location", kind: "text" },
    { key: "url", label: "Link", kind: "url" },
    { key: "description", label: "Description", kind: "markdown" },
  ],
  education: [
    { key: "heading", label: "Heading", kind: "text" },
    { key: "year", label: "Years", kind: "text" },
    { key: "location", label: "Location", kind: "text" },
    { key: "url", label: "Link", kind: "url" },
    { key: "description", label: "Description", kind: "markdown" },
  ],
  projects: [
    { key: "heading", label: "Name", kind: "text" },
    { key: "year", label: "Year", kind: "text" },
    { key: "url", label: "Link", kind: "url" },
    { key: "fav", label: "Favourite", kind: "flag" },
    { key: "description", label: "Description", kind: "markdown" },
    { key: "attachments", label: "Media", kind: "media" },
  ],
  volunteering: [
    { key: "heading", label: "Heading", kind: "text" },
    { key: "year", label: "Years", kind: "text" },
    { key: "location", label: "Location", kind: "text" },
    { key: "url", label: "Link", kind: "url" },
    { key: "description", label: "Description", kind: "markdown" },
  ],
  certifications: [
    { key: "heading", label: "Heading", kind: "text" },
    { key: "year", label: "Year", kind: "text" },
    { key: "url", label: "Link", kind: "url" },
    { key: "description", label: "Description", kind: "markdown" },
    { key: "attachments", label: "Media", kind: "media" },
  ],
};

export const content = profile as unknown as Profile;
