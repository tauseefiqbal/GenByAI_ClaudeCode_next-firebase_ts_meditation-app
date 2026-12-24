import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";
import { getCatalog, getExercises, getPrograms } from "@/server/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [
    "",
    "/meditations",
    "/breathing",
    "/sleep",
    "/programs",
    "/exercises",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
  ];
  const [meditations, programs, exercises] = await Promise.all([
    getCatalog(),
    getPrograms(),
    getExercises(),
  ]);
  return [
    ...pages.map((path) => ({ url: `${SITE.url}${path}` })),
    ...meditations.map((m) => ({
      url: `${SITE.url}/meditations/${m.slug}`,
      lastModified: m.updatedAt,
    })),
    ...programs.map((p) => ({ url: `${SITE.url}/programs/${p.slug}` })),
    ...exercises.map((e) => ({ url: `${SITE.url}/exercises/${e.slug}` })),
  ];
}
