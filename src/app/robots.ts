import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/dashboard",
        "/favorites",
        "/history",
        "/journal",
        "/my-programs",
        "/settings",
      ],
    },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
