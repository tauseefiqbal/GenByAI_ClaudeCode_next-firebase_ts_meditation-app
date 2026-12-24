import Link from "next/link";
import { toTrack } from "@/components/meditation/meditation-card";
import { PlayButton } from "@/components/meditation/play-button";
import { Badge } from "@/components/ui/display";
import { formatClock, formatMinutes } from "@/lib/utils";
import { formatDateTime } from "@/lib/utils/dates";
import type { MeditationSummary, SessionRecord } from "@/types";

export function SessionList({
  sessions,
  catalog,
  timezone,
}: {
  sessions: SessionRecord[];
  catalog: MeditationSummary[];
  timezone: string;
}) {
  const byId = new Map(catalog.map((m) => [m.id, m]));
  return (
    <ul className="divide-y rounded-3xl border bg-card px-5 sm:px-6">
      {sessions.map((s) => {
        const meditation = s.kind === "meditation" ? byId.get(s.meditationId) : undefined;
        const href = meditation
          ? `/meditations/${meditation.slug}`
          : s.kind === "breathing"
            ? "/breathing"
            : s.kind === "exercise"
              ? `/exercises/${s.slug}`
              : null;
        const unfinished = s.completionStatus !== "completed";
        return (
          <li key={s.id} className="flex items-center gap-4 py-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {href ? (
                  <Link href={href} className="rounded-sm hover:underline">
                    {s.title}
                  </Link>
                ) : (
                  s.title
                )}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                <time dateTime={s.startedAt}>{formatDateTime(s.startedAt, timezone)}</time>
                <span className="block sm:inline sm:before:content-[',_']">
                  {s.categoryName}, {formatMinutes(s.durationSeconds)}
                </span>
              </p>
            </div>
            <Badge tone={unfinished ? "sand" : "sage"}>
              {unfinished ? "Not finished" : "Completed"}
            </Badge>
            {meditation &&
              (unfinished && s.lastPosition >= 10 ? (
                <PlayButton
                  track={toTrack(meditation)}
                  label={
                    <>
                      Resume<span className="sr-only"> {s.title}</span> at{" "}
                      {formatClock(s.lastPosition)}
                    </>
                  }
                  size="sm"
                  variant="secondary"
                  className="hidden h-11 sm:inline-flex"
                  resume={{
                    sessionId: s.id,
                    position: s.lastPosition,
                    listened: s.durationSeconds,
                  }}
                />
              ) : null)}
            {meditation && (
              <PlayButton
                track={toTrack(meditation)}
                variant="outline"
                className={unfinished && s.lastPosition >= 10 ? "sm:hidden" : undefined}
                resume={
                  unfinished && s.lastPosition >= 10
                    ? { sessionId: s.id, position: s.lastPosition, listened: s.durationSeconds }
                    : undefined
                }
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
