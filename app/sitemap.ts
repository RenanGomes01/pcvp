import { siteConfig } from "@/config/site";
import type { MetadataRoute } from "next";

/** /sitemap.xml: a home (seções são âncoras dela) e a loja. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteConfig.url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${siteConfig.url}/loja`, changeFrequency: "weekly", priority: 0.8 },
  ];
}
