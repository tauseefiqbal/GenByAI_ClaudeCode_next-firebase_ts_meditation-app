import type { Difficulty, MeditationSummary } from "@/types";

export const DURATION_FILTERS = {
  short: { label: "Under 10 min", min: 0, max: 599 },
  medium: { label: "10 to 20 min", min: 600, max: 1200 },
  long: { label: "Over 20 min", min: 1201, max: Infinity },
} as const;
export type DurationFilter = keyof typeof DURATION_FILTERS;

export const SORTS = {
  recommended: "Recommended",
  popular: "Most popular",
  newest: "Newest",
} as const;
export type Sort = keyof typeof SORTS;

export interface CatalogQuery {
  q: string;
  category: string;
  duration: DurationFilter | "";
  difficulty: Difficulty | "";
  instructor: string;
  sort: Sort;
  view: "grid" | "list";
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

export function parseCatalogQuery(params: RawParams): CatalogQuery {
  const one = (key: string) => {
    const v = params[key];
    return ((Array.isArray(v) ? v[0] : v) ?? "").trim().slice(0, 100);
  };
  const oneOf = <T extends string>(key: string, allowed: readonly T[]) =>
    allowed.find((a) => a === one(key));
  return {
    q: one("q"),
    category: one("category"),
    instructor: one("instructor"),
    duration: oneOf("duration", Object.keys(DURATION_FILTERS) as DurationFilter[]) ?? "",
    difficulty: oneOf("difficulty", ["beginner", "intermediate", "advanced"] as const) ?? "",
    sort: oneOf("sort", Object.keys(SORTS) as Sort[]) ?? "recommended",
    view: one("view") === "list" ? "list" : "grid",
    page: Math.max(1, Math.trunc(Number(one("page"))) || 1),
  };
}

export function filterMeditations(items: MeditationSummary[], query: CatalogQuery) {
  const words = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  const range = query.duration ? DURATION_FILTERS[query.duration] : null;
  const matches = items.filter((m) => {
    if (query.category && m.categoryId !== query.category) return false;
    if (query.instructor && m.instructorId !== query.instructor) return false;
    if (query.difficulty && m.difficulty !== query.difficulty) return false;
    if (range && (m.duration < range.min || m.duration > range.max)) return false;
    if (words.length === 0) return true;
    const haystack = [m.title, m.shortDescription, m.categoryName, m.instructorName, ...m.tags]
      .join(" ")
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
  const newest = (a: MeditationSummary, b: MeditationSummary) =>
    b.createdAt.localeCompare(a.createdAt);
  const popular = (a: MeditationSummary, b: MeditationSummary) =>
    b.playCount - a.playCount || newest(a, b);
  const comparators = {
    newest,
    popular,
    recommended: (a: MeditationSummary, b: MeditationSummary) =>
      Number(b.isFeatured) - Number(a.isFeatured) || popular(a, b),
  };
  return matches.sort(comparators[query.sort]);
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages);
  return {
    items: items.slice((current - 1) * pageSize, current * pageSize),
    page: current,
    pages,
    total: items.length,
  };
}

/** Same category first, then shared tags, then popularity. */
export function relatedMeditations(
  target: Pick<MeditationSummary, "id" | "categoryId" | "tags">,
  all: MeditationSummary[],
  limit = 3,
) {
  const score = (m: MeditationSummary) =>
    (m.categoryId === target.categoryId ? 10 : 0) +
    m.tags.filter((t) => target.tags.includes(t)).length;
  return all
    .filter((m) => m.id !== target.id)
    .sort((a, b) => score(b) - score(a) || b.playCount - a.playCount)
    .slice(0, limit);
}
