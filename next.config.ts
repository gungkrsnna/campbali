import type { NextConfig } from "next";

// Photos uploaded in the admin live in the Supabase "media" bucket; only that bucket is allowed.
const supabaseUrl = process.env.SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/media/**`)] : [],
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Keep the dev-only "N" badge in the bottom-right corner.
  devIndicators: { position: "bottom-right" },
  turbopack: {
    rules: {
      "*.css": {
        // Let Next.js preserve scoped class exports for CSS Modules.
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
