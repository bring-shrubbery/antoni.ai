// Resolves the filenames in content/profile.json to built media: images are
// resized to WebP, videos are copied as they are.
import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import type { MediaRef } from "./profile";

const images = import.meta.glob<ImageMetadata>("/data/media/*.{jpg,jpeg,png,webp,avif,gif}", { import: "default", eager: true });
const videos = import.meta.glob<string>("/data/media/*.{mp4,webm,mov}", { query: "?url", import: "default", eager: true });

const byName = <T>(files: Record<string, T>) =>
  new Map(Object.entries(files).map(([path, value]) => [path.split("/").pop()!, value]));
const imageFiles = byName(images);
const videoFiles = byName(videos);

/** What the page components get for each attachment. */
export interface Media {
  type: "image" | "video";
  /** Full size, for the lightbox. */
  url: string;
  /** Smaller copy for the inline strip; the same as `url` for videos. */
  thumb: string;
  width: number;
  height: number;
}

export function imageFile(file: string): ImageMetadata {
  const image = imageFiles.get(file);
  if (!image) throw new Error(`content/profile.json refers to data/media/${file}, which isn't there.`);
  return image;
}

export async function resolveMedia(ref: MediaRef): Promise<Media> {
  const video = videoFiles.get(ref.file);
  if (video) return { type: "video", url: video, thumb: video, width: 16, height: 9 };
  const image = imageFile(ref.file);
  const size = (width: number) => getImage({ src: image, width: Math.min(width, image.width), format: "webp", quality: 82 });
  const [full, thumb] = await Promise.all([size(2400), size(1080)]);
  return { type: "image", url: full.src, thumb: thumb.src, width: image.width, height: image.height };
}
