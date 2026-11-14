export const BILL_BUCKET = "court-bills";
export const BILL_MAX_BYTES = 5 * 1024 * 1024; // 5MB
// Only raster images — SVG is rejected (stored-XSS vector).
export const BILL_MIME = ["image/jpeg", "image/png", "image/webp"];
export const BILL_EXTS = [".jpg", ".jpeg", ".png", ".webp"];

/** Pulls the storage path out of a public `/object/public/<bucket>/` URL. */
export function extractBillPath(url: string): string | null {
  const marker = `/object/public/${BILL_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return url.slice(idx + marker.length) || null;
}
