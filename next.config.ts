import type { NextConfig } from "next";

/**
 * Cache Components is OFF on purpose (D-018): public pages render per request so
 * a revoked consent disappears instantly and crawlers always get full HTML with
 * a correct status code.
 */
const nextConfig: NextConfig = {
  // Metadata always goes in <head>, not streamed: unknown AI crawlers must see it too.
  htmlLimitedBots: /.*/,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/s/:slug.md", destination: "/api/profile-md/:slug" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
