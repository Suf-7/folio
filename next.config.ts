import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This app is fully authenticated and request-specific, so static caching
  // would hide fresh document and sharing state.
  cacheComponents: false,
  partialPrefetching: false,
  serverExternalPackages: ["pg", "mammoth"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
