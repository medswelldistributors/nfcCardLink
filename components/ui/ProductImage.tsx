"use client";
// next/image through the Cloudinary loader. Falls back to the old "No Image" SVG when there is no URL or it fails.
import Image from "next/image";
import { useState } from "react";

// The exact placeholder the old card used (legacy/product.js onerror).
export const NO_IMAGE_SRC =
  "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23f8f9fa%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23adb5bd%22 font-size=%2210%22>No Image</text></svg>";

export const CARD_IMAGE_SIZES = "(max-width: 575px) 100vw, (max-width: 767px) 50vw, (max-width: 1199px) 33vw, 25vw";

type Props = {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  /** Preload (LCP candidates only). Every other image is lazy. */
  preload?: boolean;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
};

export function ProductImage({ src, alt, className = "", sizes = CARD_IMAGE_SIZES, preload = false, width = 400, height = 400, style }: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={NO_IMAGE_SRC} alt={alt} className={`${className} error`.trim()} width={width} height={height} style={style} />;
  }
  return <Image src={src} alt={alt} width={width} height={height} sizes={sizes} preload={preload} className={className} style={style} onError={() => setFailed(true)} />;
}
