import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  trailingSlash: false,
  reactStrictMode: true,
  images: {
    loader: "custom",
    loaderFile: "./lib/cloudinary-loader.ts",
    // Few widths = few Cloudinary derived images (the free plan counts transformations).
    deviceSizes: [320, 480, 640, 768, 1080],
    imageSizes: [96, 160, 240],
  },
};

export default config;
