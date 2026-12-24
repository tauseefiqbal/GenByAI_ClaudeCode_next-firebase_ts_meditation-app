"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Circle } from "lucide-react";
import { toast } from "sonner";
import { PlayButton } from "@/components/meditation/play-button";
import { Button } from "@/components/ui/button";
import { Badge, ProgressBar } from "@/components/ui/display";
import { ConfirmDialog } from "@/components/ui/overlays";
import { useAuth } from "@/contexts/auth-context";
import type { PlayerTrack } from "@/hooks/use-player";
import { cn, formatMinutes, plural } from "@/lib/utils";
import { programPercent } from "@/lib/utils/programs";
import {
  fetchProgress,
  leaveProgram,
  startProgram,
  toggleProgramDay,
} from "@/services/program.service";

export interface DayView {
  dayNumber: number;
  title: string;
  description: string;
  meditations: PlayerTrack[];
  exercises: { slug: string; title: string; estimatedMinutes: number }[];
}
type Progress = Awaited<ReturnType<typeof fetchProgress>>;

export function ProgramTracker({
  programId,
  slug,
  days,
}: {
  programId: string;
  slug: string;
  days: DayView[];
}) {
  const { status, user } = useAuth();
  const router = useRouter();
  const [progress, setProgress] = useState<Progress>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let ignore = false;
    fetchProgress(uid, programId)
      .then((p) => !ignore && setProgress(p))
      .catch(() => !ignore && toast.error("We couldn't load your progress. Refresh to try again."))
      .finally(() => !ignore && setLoaded(true));
    return () => {
      ignore = true;
    };
  }, [uid, programId]);

  async function run(work: () => Promise<Progress>, message?: string) {
    setBusy(true);
    try {
      const next = await work();
      setProgress(next);
      if (next?.status === "completed" && progress?.status !== "completed")
        toast.success("You finished the whole program. Lovely work.");
      else if (message) toast.success(message);
      router.refresh();
    } catch {
      toast.error("That didn't save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function start() {
    if (!uid) router.push(`/login?next=${encodeURIComponent(`/programs/${slug}`)}`);
    else void run(() => startProgram(uid, programId), "Program started. Day 1 is ready.");
  }

  const waiting = status === "loading" || (status === "signed-in" && !loaded);
  const percent = progress ? programPercent(progress.completedDays, days.length) : 0;

  return (
    <div>
      <div className="rounded-3xl bg-sage p-6 text-sage-foreground sm:p-8">
        {progress ? (
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="min-w-60 flex-1">
              <p className="heading-display text-2xl">
                {progress.status === "completed"
                  ? "Program complete"
                  : `You're on day ${progress.currentDay}`}
              </p>
              <ProgressBar value={percent} label="Program progress" className="mt-4" />
              <p className="mt-2 text-sm">
                {progress.completedDays.length} of {plural(days.length, "day")} done
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {progress.status === "active" && (
                <Button asChild>
                  <a href={`#day-${progress.currentDay}`}>Resume program</a>
                </Button>
              )}
              <ConfirmDialog
                trigger={<Button variant="ghost">Leave program</Button>}
                title="Leave this program?"
                confirmLabel="Leave program"
                description="Your progress in this program will be deleted. Your meditation history stays."
                onConfirm={() =>
                  run(async () => {
                    await leaveProgram(uid!, programId);
                    return null;
                  }, "You've left the program.")
                }
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-5">
            <p className="max-w-md">
              Start the program to track each day. You can listen to any session without starting.
            </p>
            <Button size="lg" onClick={start} disabled={waiting || busy}>
              {status === "signed-out" ? "Sign in to start" : "Start program"}
            </Button>
          </div>
        )}
      </div>

      <ol className="mt-10 space-y-4">
        {days.map((day) => {
          const done = progress?.completedDays.includes(day.dayNumber) ?? false;
          const current = progress?.status === "active" && progress.currentDay === day.dayNumber;
          return (
            <li
              key={day.dayNumber}
              id={`day-${day.dayNumber}`}
              className={cn(
                "rounded-3xl border bg-card p-5 sm:p-6",
                current && "border-sage-strong ring-1 ring-sage-strong",
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="heading-display text-xl">
                    Day {day.dayNumber}: {day.title}
                  </h3>
                  {day.description && (
                    <p className="mt-1 text-muted-foreground">{day.description}</p>
                  )}
                </div>
                {current && <Badge className="shrink-0">Up next</Badge>}
              </div>
              <ul className="mt-4 space-y-2">
                {day.meditations.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-muted/70 py-2 pr-2 pl-4"
                  >
                    <Link
                      href={`/meditations/${m.slug}`}
                      className="min-w-0 rounded-sm hover:underline"
                    >
                      <span className="font-semibold">{m.title}</span>{" "}
                      <span className="text-sm text-muted-foreground">
                        {formatMinutes(m.duration)}
                      </span>
                    </Link>
                    <PlayButton track={m} />
                  </li>
                ))}
                {day.exercises.map((e) => (
                  <li
                    key={e.slug}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-muted/70 py-2 pr-2 pl-4"
                  >
                    <span>
                      <span className="font-semibold">{e.title}</span>{" "}
                      <span className="text-sm text-muted-foreground">
                        {e.estimatedMinutes} min exercise
                      </span>
                    </span>
                    <Button asChild variant="secondary">
                      <Link href={`/exercises/${e.slug}`}>
                        Open<span className="sr-only"> {e.title}</span>
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
              {progress && (
                <Button
                  variant={done ? "secondary" : "outline"}
                  size="sm"
                  className="mt-4 h-11"
                  disabled={busy}
                  aria-pressed={done}
                  onClick={() =>
                    run(() => toggleProgramDay(uid!, programId, day.dayNumber, days.length))
                  }
                >
                  {done ? <Check /> : <Circle />}{" "}
                  {done ? `Day ${day.dayNumber} done` : `Mark day ${day.dayNumber} done`}
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
