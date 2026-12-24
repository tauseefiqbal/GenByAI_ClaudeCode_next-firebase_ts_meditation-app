import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { FavoriteButton } from "@/components/meditation/favorite-button";
import { Artwork, MeditationCard, toTrack } from "@/components/meditation/meditation-card";
import { PlayButton } from "@/components/meditation/play-button";
import { Badge } from "@/components/ui/display";
import { DIFFICULTIES, KINDS, SITE } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";
import { formatClock, formatMinutes } from "@/lib/utils";
import { relatedMeditations } from "@/lib/utils/catalog";
import { getCatalog, getInstructors, getMeditationBySlug } from "@/server/content";

type Props = PageProps<"/meditations/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const m = await getMeditationBySlug(slug);
  if (!m) return { title: "Meditation not found" };
  return pageMetadata(
    m.title,
    m.shortDescription,
    `/meditations/${m.slug}`,
    m.thumbnailURL || undefined,
  );
}

export default async function MeditationPage({ params }: Props) {
  const { slug } = await params;
  const [meditation, catalog, instructors] = await Promise.all([
    getMeditationBySlug(slug),
    getCatalog(),
    getInstructors(),
  ]);
  const summary = catalog.find((m) => m.id === meditation?.id);
  if (!meditation || !summary) notFound();
  const instructor = instructors.find((i) => i.id === meditation.instructorId);
  const related = relatedMeditations(summary, catalog);
  const structured = {
    "@context": "https://schema.org",
    "@type": "AudioObject",
    name: meditation.title,
    description: meditation.shortDescription,
    duration: `PT${Math.round(meditation.duration / 60)}M`,
    thumbnailUrl: meditation.thumbnailURL,
    url: `${SITE.url}/meditations/${meditation.slug}`,
    uploadDate: meditation.createdAt,
    isAccessibleForFree: true,
  };

  return (
    <article className="container-page py-10 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }}
      />
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-4/3 overflow-hidden rounded-[2rem] bg-sage shadow-soft">
          <Artwork src={meditation.thumbnailURL} preload sizes="(min-width: 1024px) 560px, 92vw" />
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{summary.categoryName}</Badge>
            <Badge tone="lavender">{KINDS[meditation.kind]}</Badge>
          </div>
          <h1 className="heading-display mt-5 text-4xl sm:text-5xl">{meditation.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {meditation.description}
          </p>
          <dl className="mt-7 grid grid-cols-3 gap-4 border-y py-5">
            {[
              ["Length", formatMinutes(meditation.duration)],
              ["Level", DIFFICULTIES[meditation.difficulty]],
              ["Guide", summary.instructorName],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-sm text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7 flex flex-wrap gap-3">
            <PlayButton track={toTrack(summary)} label="Start meditation" expand />
            <FavoriteButton meditationId={meditation.id} title={meditation.title} showLabel />
          </div>
        </div>
      </div>

      <div className="mt-20 grid gap-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-12">
          <section>
            <h2 className="heading-display text-2xl">What it&apos;s good for</h2>
            <ul className="mt-5 space-y-3">
              {meditation.benefits.map((b) => (
                <li key={b} className="flex gap-3">
                  <Check
                    aria-hidden
                    className="mt-1 size-4 shrink-0 text-sage-strong"
                    strokeWidth={3}
                  />
                  {b}
                </li>
              ))}
            </ul>
            {meditation.recommendedFor && (
              <p className="mt-6 text-muted-foreground">
                <span className="font-semibold text-foreground">Recommended for:</span>{" "}
                {meditation.recommendedFor}
              </p>
            )}
          </section>
          {meditation.transcript.length > 0 && (
            <details className="group rounded-3xl border bg-card p-6">
              <summary className="heading-display cursor-pointer rounded-sm text-xl">
                Read the transcript
              </summary>
              <ol className="mt-5 space-y-3">
                {meditation.transcript.map((cue) => (
                  <li key={cue.at} className="grid grid-cols-[3.5rem_1fr] gap-3">
                    <span className="text-sm leading-7 text-muted-foreground tabular-nums">
                      {formatClock(cue.at)}
                    </span>
                    <span className="leading-7">{cue.text}</span>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
        {instructor && (
          <aside className="h-fit rounded-3xl bg-muted p-7">
            <div className="flex items-center gap-4">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-full">
                <Artwork src={instructor.photoURL} sizes="64px" />
              </span>
              <h2 className="heading-display text-xl">Your guide, {instructor.name}</h2>
            </div>
            <p className="mt-4">{instructor.bio}</p>
            <p className="mt-3 text-sm text-muted-foreground">
              {instructor.credentialsOrDescription}
            </p>
          </aside>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="heading-display text-3xl">You might also like</h2>
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((m) => (
              <MeditationCard key={m.id} meditation={m} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
