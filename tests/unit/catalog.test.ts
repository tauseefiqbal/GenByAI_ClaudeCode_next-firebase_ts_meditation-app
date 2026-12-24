import { describe, expect, it } from "vitest";
import {
  filterMeditations,
  paginate,
  parseCatalogQuery,
  relatedMeditations,
} from "@/lib/utils/catalog";
import { recommendFor } from "@/lib/utils/recommend";
import type { MeditationSummary } from "@/types";

const make = (id: string, over: Partial<MeditationSummary> = {}): MeditationSummary => ({
  id,
  slug: id,
  title: id,
  shortDescription: "",
  thumbnailURL: "",
  audioURL: "",
  audioMode: "loop",
  kind: "guided",
  duration: 600,
  categoryId: "focus",
  categoryName: "Focus",
  instructorId: "maya",
  instructorName: "Maya",
  difficulty: "beginner",
  recommendedFor: "",
  tags: [],
  isFeatured: false,
  isPublished: true,
  playCount: 0,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  ...over,
});
const items = [
  make("rain", {
    title: "Rain on the Roof",
    duration: 1800,
    categoryId: "sleep",
    categoryName: "Sleep",
    tags: ["weather"],
    playCount: 5,
  }),
  make("focus", {
    title: "One Thing",
    duration: 300,
    instructorId: "wren",
    createdAt: "2026-02-01",
  }),
  make("lake", { title: "Lake Walk", difficulty: "advanced", isFeatured: true }),
];
const ids = (params: Record<string, string>) =>
  filterMeditations(items, parseCatalogQuery(params)).map((m) => m.id);

describe("meditation filtering", () => {
  it("searches titles, tags, categories and guides, needing every word", () => {
    expect(ids({ q: "ROOF rain" })).toEqual(["rain"]);
    expect(ids({ q: "weather" })).toEqual(["rain"]);
    expect(ids({ q: "sleep" })).toEqual(["rain"]);
    expect(ids({ q: "rain missing" })).toEqual([]);
  });
  it("filters by each field and combines them", () => {
    expect(ids({ category: "sleep" })).toEqual(["rain"]);
    expect(ids({ duration: "short" })).toEqual(["focus"]);
    expect(ids({ duration: "medium" })).toEqual(["lake"]);
    expect(ids({ duration: "long" })).toEqual(["rain"]);
    expect(ids({ difficulty: "advanced" })).toEqual(["lake"]);
    expect(ids({ instructor: "wren", duration: "long" })).toEqual([]);
  });
  it("sorts", () => {
    expect(ids({ sort: "popular" })[0]).toBe("rain");
    expect(ids({ sort: "newest" })[0]).toBe("focus");
    expect(ids({})[0]).toBe("lake");
  });
  it("ignores invalid parameters", () => {
    expect(
      parseCatalogQuery({ page: "-3", sort: "drop table", difficulty: "x", view: "?" }),
    ).toMatchObject({ page: 1, sort: "recommended", difficulty: "", view: "grid" });
  });
  it("clamps the page number", () => {
    expect(paginate([1, 2, 3], 9, 2)).toEqual({ items: [3], page: 2, pages: 2, total: 3 });
    expect(paginate([], 1, 12).pages).toBe(1);
  });
  it("relates by category without including itself", () => {
    const related = relatedMeditations(items[1]!, items);
    expect(related.map((m) => m.id)).toEqual(["lake", "rain"]);
  });
});

describe("daily recommendation", () => {
  const profile = {
    interests: ["focus"],
    experienceLevel: "beginner" as const,
    preferredMeditationDuration: 5,
  };
  const input = { catalog: items, profile, recentIds: [], day: "2026-01-01", hour: 10 };
  it("matches interests and is stable for the day", () => {
    expect(recommendFor(input)?.id).toBe("focus");
    expect(recommendFor(input)).toEqual(recommendFor(input));
  });
  it("handles an empty catalogue", () =>
    expect(recommendFor({ ...input, catalog: [] })).toBeNull());
});
