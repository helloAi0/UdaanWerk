import type { MetadataRoute } from "next";
import { SITE_META } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_META.url,
      lastModified: new Date("2026-11-27"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
