import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // See lib/undici-fetch.ts: undici does not work on Cloudflare Workers.
    resolveAlias: { undici: "./lib/undici-fetch.ts" },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.goodfon.com",
      },
      {
        protocol: "https",
        hostname: "files.bo3.gg",
      },      
      {
        protocol: "https",
        hostname: "wallpapers.com",
      },
      {
        protocol: "https",
        hostname: "img.esportsku.com",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;