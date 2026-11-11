import { BUSINESS } from "./site";

/** Inserts a Cloudinary transformation after "/upload/". Other hosts pass through untouched. */
export function cloudinaryTransform(url: string, transformation: string) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/${transformation}/`);
}

/** 1200×630 JPEG for Open Graph (WhatsApp and Facebook previews want JPEG). No image → the banner on black. */
export function ogImage(url: string | null) {
  return url ? cloudinaryTransform(url, "f_jpg,q_auto,w_1200,h_630,c_pad,b_white") : cloudinaryTransform(BUSINESS.bannerImage, "f_jpg,q_auto,w_1200,h_630,c_pad,b_black");
}

/** A resized copy for structured data (w_400, w_800). */
export const resized = (url: string, width: number) => cloudinaryTransform(url, `f_auto,q_auto,c_limit,w_${width}`);
