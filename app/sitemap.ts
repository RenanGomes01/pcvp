import { siteConfig } from "@/config/site";
import type { MetadataRoute } from "next";

/** /sitemap.xml: o site público é uma página só (as seções são âncoras da home). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${siteConfig.url}/`, changeFrequency: "weekly", priority: 1 }];
}
