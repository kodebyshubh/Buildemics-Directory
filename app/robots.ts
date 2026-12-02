import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo/site";

/** Search and AI crawlers are welcome on public pages; private areas are blocked for everyone. */
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot"];
const PRIVATE = ["/me", "/api/me", "/login", "/signup"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: absolute("/sitemap.xml"),
    host: absolute("/"),
  };
}
