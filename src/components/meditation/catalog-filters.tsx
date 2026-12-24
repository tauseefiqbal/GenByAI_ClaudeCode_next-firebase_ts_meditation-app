"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGrid, List, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { DIFFICULTIES } from "@/lib/constants";
import { DURATION_FILTERS, SORTS, type CatalogQuery } from "@/lib/utils/catalog";
import { cn } from "@/lib/utils";

interface Props {
  query: CatalogQuery;
  categories: { id: string; name: string }[];
  instructors: { id: string; name: string }[];
}

/** Filters live in the URL, so results are server-rendered, shareable and survive the back button. */
export function CatalogFilters({ query, categories, instructors }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(query.q);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function update(changes: Partial<Record<keyof CatalogQuery, string>>) {
    const params = new URLSearchParams(window.location.search);
    params.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    startTransition(() =>
      router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false }),
    );
  }

  const activeCount = [query.category, query.duration, query.difficulty, query.instructor].filter(
    Boolean,
  ).length;
  const select = (
    label: string,
    key: keyof CatalogQuery,
    value: string,
    all: string,
    options: [string, string][],
  ) => (
    <label className="block text-sm font-semibold">
      <span className="mb-1.5 block">{label}</span>
      <Select value={value} onChange={(e) => update({ [key]: e.target.value })}>
        {all && <option value="">{all}</option>}
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </Select>
    </label>
  );

  return (
    <search aria-busy={pending} className="mt-10 block rounded-3xl border bg-card p-4 sm:p-5">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search
            aria-hidden
            className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search meditations"
            placeholder="Search by name, topic or guide"
            className="pl-11"
            value={search}
            onChange={(e) => {
              const value = e.target.value;
              setSearch(value);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => update({ q: value.trim() }), 300);
            }}
          />
        </div>
        <Button
          variant="outline"
          className="px-4 lg:hidden"
          aria-expanded={open}
          aria-controls="catalog-filters"
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal aria-hidden /> Filters{activeCount > 0 && ` (${activeCount})`}
        </Button>
        <div
          role="group"
          aria-label="Layout"
          className="hidden rounded-full border border-input/60 sm:flex"
        >
          {(
            [
              ["grid", "Grid view", LayoutGrid],
              ["list", "List view", List],
            ] as const
          ).map(([view, label, Icon]) => (
            <Button
              key={view}
              variant="ghost"
              size="icon"
              aria-label={label}
              aria-pressed={query.view === view}
              className={cn(query.view === view && "bg-sage text-sage-foreground")}
              onClick={() => update({ view: view === "list" ? "list" : "" })}
            >
              <Icon />
            </Button>
          ))}
        </div>
      </div>
      <div
        id="catalog-filters"
        className={cn("mt-4 gap-4 sm:grid-cols-2 lg:grid lg:grid-cols-5", open ? "grid" : "hidden")}
      >
        {select(
          "Category",
          "category",
          query.category,
          "All categories",
          categories.map((c) => [c.id, c.name]),
        )}
        {select(
          "Length",
          "duration",
          query.duration,
          "Any length",
          Object.entries(DURATION_FILTERS).map(([k, v]) => [k, v.label]),
        )}
        {select(
          "Level",
          "difficulty",
          query.difficulty,
          "All levels",
          Object.entries(DIFFICULTIES),
        )}
        {select(
          "Guide",
          "instructor",
          query.instructor,
          "All guides",
          instructors.map((c) => [c.id, c.name]),
        )}
        {select("Sort by", "sort", query.sort, "", Object.entries(SORTS))}
      </div>
    </search>
  );
}
