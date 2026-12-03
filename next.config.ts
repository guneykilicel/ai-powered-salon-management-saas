import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Meta/AI e2e testleri (playwright.meta.config.ts) ayrı klasörde derlenir;
  // açık bir geliştirme sunucusunun .next'iyle çakışmasın.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;
