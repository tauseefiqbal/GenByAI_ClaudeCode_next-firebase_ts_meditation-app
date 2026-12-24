import Link from "next/link";
import { Search } from "lucide-react";
import { CatalogFilters } from "@/components/meditation/catalog-filters";
import { MeditationCard } from "@/components/meditation/meditation-card";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/display";
import { Pagination } from "@/components/ui/pagination";
import { pageMetadata } from "@/lib/metadata";
import { cn, plural } from "@/lib/utils";
import { filterMeditations, paginate, parseCatalogQuery } from "@/lib/utils/catalog";
import { getCatalog, getCategories, getInstructors } from "@/server/content";

export const metadata = pageMetadata(
  "Explore meditations",
  "Browse free guided meditations, sleep stories and soundscapes by category, length, level and guide.",
  "/meditations",
);

export default async function MeditationsPage({ searchParams }: PageProps<"/meditations">) {
  const params = await searchParams;
  const query = parseCatalogQuery(params);
  const [catalog, categories, instructors] = await Promise.all([
    getCatalog(),
    getCategories(),
    getInstructors(),
  ]);
  const { items, page, pages, total } = paginate(filterMeditations(catalog, query), query.page, 12);
  const category = categories.find((c) => c.id === query.category);

  const hrefFor = (n: number) => {
    const next = new URLSearchParams(
      Object.entries(params).flatMap(([k, v]) =>
        typeof v === "string" && k !== "page" ? [[k, v]] : [],
      ),
    );
    if (n > 1) next.set("page", String(n));
    return `/meditations${next.size ? `?${next}` : ""}`;
  };

  return (
    <div className="container-page py-14 sm:py-20">
      <PageHeader title={category?.name ?? "Explore meditations"}>
        {category?.description ?? "Find something for the next five minutes, or the next hour."}
      </PageHeader>
      <CatalogFilters
        query={query}
        categories={categories.map(({ id, name }) => ({ id, name }))}
        instructors={instructors.map(({ id, name }) => ({ id, name }))}
      />
      <p role="status" className="mt-8 mb-5 text-sm text-muted-foreground">
        {plural(total, "session")}
      </p>
      {items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No sessions match"
          action={
            <Button asChild variant="outline">
              <Link href="/meditations">Clear all filters</Link>
            </Button>
          }
        >
          Try a shorter search, or take one of the filters away.
        </EmptyState>
      ) : (
        <div
          className={cn(
            "grid gap-6",
            query.view === "list" ? "lg:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {items.map((m) => (
            <MeditationCard key={m.id} meditation={m} view={query.view} heading="h2" />
          ))}
        </div>
      )}
      <Pagination page={page} pages={pages} hrefFor={hrefFor} />
    </div>
  );
}
