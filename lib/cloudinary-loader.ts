// next/image custom loader: ask Cloudinary for a resized, re-encoded copy instead of the original PNG.
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.includes("res.cloudinary.com") || !src.includes("/upload/")) return src; // pass other hosts through untouched
  return src.replace("/upload/", `/upload/f_auto,q_${quality ?? "auto"},c_limit,w_${width}/`);
}
