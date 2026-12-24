import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Artwork, toTrack } from "@/components/meditation/meditation-card";
import { ProgramTracker, type DayView } from "@/components/programs/program-tracker";
import { DIFFICULTIES } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";
import { plural } from "@/lib/utils";
import { getCatalog, getExercises, getProgramBySlug } from "@/server/content";

type Props = PageProps<"/programs/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getProgramBySlug((await params).slug);
  if (!found) return { title: "Program not found" };
  const { program: p } = found;
  return pageMetadata(p.title, p.description, `/programs/${p.slug}`, p.thumbnailURL || undefined);
}

export default async function ProgramPage({ params }: Props) {
  const { slug } = await params;
  const [found, catalog, exercises] = await Promise.all([
    getProgramBySlug(slug),
    getCatalog(),
    getExercises(),
  ]);
  if (!found) notFound();
  const { program, days } = found;
  const tracks = new Map(catalog.map((m) => [m.id, toTrack(m)]));
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const view: DayView[] = days.map((d) => ({
    dayNumber: d.dayNumber,
    title: d.title,
    description: d.description,
    meditations: d.meditationIds.flatMap((id) => tracks.get(id) ?? []),
    exercises: d.exerciseIds.flatMap((id) => {
      const e = byId.get(id);
      return e ? { slug: e.slug, title: e.title, estimatedMinutes: e.estimatedMinutes } : [];
    }),
  }));
  return (
    <article className="container-page py-10 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <h1 className="heading-display text-4xl sm:text-5xl">{program.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            {program.description}
          </p>
          <p className="mt-6 font-semibold">
            {plural(program.durationDays, "day")}, {plural(program.sessionCount, "session")},{" "}
            {DIFFICULTIES[program.difficulty].toLowerCase()} level
          </p>
        </div>
        <div className="relative aspect-3/2 overflow-hidden rounded-[2rem] bg-sage shadow-soft">
          <Artwork src={program.thumbnailURL} preload sizes="(min-width: 1024px) 560px, 92vw" />
        </div>
      </div>
      <h2 className="heading-display mt-16 mb-6 text-3xl">Day by day</h2>
      <ProgramTracker programId={program.id} slug={program.slug} days={view} />
    </article>
  );
}
