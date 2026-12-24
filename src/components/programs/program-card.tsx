import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Artwork } from "@/components/meditation/meditation-card";
import { ProgressBar } from "@/components/ui/display";
import { DIFFICULTIES } from "@/lib/constants";
import { plural } from "@/lib/utils";
import type { Program, UserProgram } from "@/types";

export function ProgramCard({
  program: p,
  progress,
  heading: Heading = "h3",
}: {
  program: Program;
  progress?: UserProgram;
  heading?: "h2" | "h3";
}) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border bg-card shadow-soft">
      <div className="relative aspect-3/2 overflow-hidden bg-sage">
        <Artwork
          src={p.thumbnailURL}
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 92vw"
          className="transition-transform duration-700 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <Heading className="heading-display text-xl">
          <Link href={`/programs/${p.slug}`} className="rounded-sm after:absolute after:inset-0">
            {p.title}
          </Link>
        </Heading>
        <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.description}</p>
        <p className="mt-auto flex flex-wrap items-center gap-x-2 pt-5 text-sm font-semibold">
          <CalendarDays aria-hidden className="size-4" />
          {plural(p.durationDays, "day")}, {plural(p.sessionCount, "session")}
          <span className="font-normal text-muted-foreground">{DIFFICULTIES[p.difficulty]}</span>
        </p>
        {progress && (
          <div className="mt-4">
            <ProgressBar
              value={(progress.completedDays.length / p.durationDays) * 100}
              label={`${p.title} progress`}
            />
            <p className="mt-2 text-sm text-muted-foreground">
              {progress.status === "completed"
                ? "Completed"
                : `${progress.completedDays.length} of ${p.durationDays} days done`}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
