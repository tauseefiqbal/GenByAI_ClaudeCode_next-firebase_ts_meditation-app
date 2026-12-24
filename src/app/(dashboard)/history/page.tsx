import Link from "next/link";
import { History } from "lucide-react";
import { SessionList } from "@/components/dashboard/session-list";
import { RefreshOnFinish } from "@/components/dashboard/dashboard-live";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { cn } from "@/lib/utils";
import { idSchema } from "@/lib/validations";
import { getHistory } from "@/server/activity";
import { getProfile, requireUser } from "@/server/auth";
import { getCatalog } from "@/server/content";

export const metadata = privatePage("History");

const FILTERS = [
  ["", "Everything"],
  ["meditation", "Meditations"],
  ["breathing", "Breathing"],
  ["exercise", "Exercises"],
] as const;

export default async function HistoryPage({ searchParams }: PageProps<"/history">) {
  const user = await requireUser("/history");
  const params = await searchParams;
  const kind = FILTERS.find(([k]) => k && k === params.kind)?.[0] ?? "";
  const before = idSchema.safeParse(params.before).data;
  const [profile, catalog, { sessions, nextCursor }] = await Promise.all([
    getProfile(user.uid),
    getCatalog(),
    getHistory(user.uid, { limit: 20, before, kind: kind || undefined }),
  ]);
  const link = (extra: Record<string, string>) =>
    `/history?${new URLSearchParams({ ...(kind && { kind }), ...extra })}`;
  return (
    <>
      <RefreshOnFinish />
      <PageHeader title="History" />
      <nav aria-label="Filter history" className="mt-7 flex flex-wrap gap-2">
        {FILTERS.map(([k, label]) => (
          <Link
            key={label}
            href={k ? `/history?kind=${k}` : "/history"}
            aria-current={kind === k ? "true" : undefined}
            className={cn(
              "rounded-full border border-input/60 px-4 py-2 text-sm font-medium",
              kind === k && "border-primary bg-primary text-primary-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        {sessions.length ? (
          <SessionList sessions={sessions} catalog={catalog} timezone={profile.timezone} />
        ) : (
          <EmptyState
            icon={History}
            title={before ? "That's everything" : "Nothing here yet"}
            action={
              <Button asChild>
                <Link href="/meditations">Find a session</Link>
              </Button>
            }
          >
            Sessions you play will be listed here, newest first.
          </EmptyState>
        )}
      </div>
      <div className="mt-8 flex justify-center gap-3">
        {before && (
          <Button asChild variant="outline">
            <Link href={link({})}>Back to newest</Link>
          </Button>
        )}
        {nextCursor && (
          <Button asChild variant="outline">
            <Link href={link({ before: nextCursor })}>Older sessions</Link>
          </Button>
        )}
      </div>
    </>
  );
}
