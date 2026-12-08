import { siteConfig } from "@/config/site";
import type { MetadataRoute } from "next";

/** /robots.txt: libera o site e esconde o painel e a API dos buscadores. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
