import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Only the home page: rooms are private-by-link. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${siteUrl()}/`, changeFrequency: "monthly", priority: 1 }];
}
