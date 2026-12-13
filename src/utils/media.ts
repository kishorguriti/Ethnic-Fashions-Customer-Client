import type { ProductMedia } from "../types/product";

// Variant media can mix images and videos; thumbnails need an image.
export const firstImageUrl = (media?: Pick<ProductMedia, "url" | "resourceType">[]) =>
  media?.find((m) => (m.resourceType ?? "image") === "image")?.url;

