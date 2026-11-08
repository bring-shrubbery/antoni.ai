// The CV, kept in content/profile.json. Media are referenced by filename
// and live in data/media/; they are resized and converted during the build.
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

export const content = profile as unknown as Profile;
