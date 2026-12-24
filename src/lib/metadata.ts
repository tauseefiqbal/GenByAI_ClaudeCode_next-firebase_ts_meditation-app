import type { Metadata } from "next";
import { SITE } from "@/lib/constants";

/** Title, description, canonical URL and social cards for one public page. */
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  image?: string,
): Metadata {
  const images = image ? { images: [image] } : { images: ["/images/og.png"] };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE.name, type: "website", ...images },
    twitter: { card: "summary_large_image", title, description, ...images },
  };
}

export const privatePage = (title: string): Metadata => ({
  title,
  robots: { index: false, follow: false },
});
