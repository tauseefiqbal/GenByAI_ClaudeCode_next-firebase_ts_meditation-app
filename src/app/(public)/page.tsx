import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Brain, HeartHandshake, MoonStar, Wind } from "lucide-react";
import { Artwork, MeditationCard } from "@/components/meditation/meditation-card";
import { ProgramCard } from "@/components/programs/program-card";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/constants";
import { inspirationFor } from "@/lib/utils/recommend";
import { getCatalog, getCategories, getPrograms } from "@/server/content";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const BENEFITS = [
  {
    icon: Brain,
    title: "Notice more",
    text: "Practice helps you catch a wandering mind sooner, and bring it back with less fuss.",
  },
  {
    icon: Wind,
    title: "Unwind on purpose",
    text: "Slow breathing and stillness give your body a clear signal that it can stand down.",
  },
  {
    icon: MoonStar,
    title: "Ease into the night",
    text: "A regular wind-down gives the day an ending, so you aren't still in it at midnight.",
  },
  {
    icon: HeartHandshake,
    title: "Be on your own side",
    text: "Kindness practices offer a friendlier way of talking to yourself when things are hard.",
  },
];

const REFLECTIONS = [
  {
    text: "I keep the five-minute session for the car park before work. I go in as myself.",
    who: "The morning commuter",
  },
  { text: "I have never once heard the end of the night train story.", who: "The light sleeper" },
  {
    text: "Some days I just do the breathing circle. That's allowed.",
    who: "The reluctant beginner",
  },
];

function SectionHeading({
  title,
  children,
  href,
  link,
}: {
  title: string;
  children?: string;
  href?: string;
  link?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-xl">
        <h2 className="heading-display text-3xl sm:text-4xl">{title}</h2>
        {children && <p className="mt-3 text-muted-foreground">{children}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-primary hover:underline"
        >
          {link} <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [catalog, categories, programs] = await Promise.all([
    getCatalog(),
    getCategories(),
    getPrograms(),
  ]);
  const featured = catalog.filter((m) => m.isFeatured && m.kind === "guided").slice(0, 3);
  const inspiration = inspirationFor(new Date());
  const structured = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE.url}/meditations?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }}
      />

      <section className="relative isolate overflow-hidden bg-[#dfe6da] text-[#22332a]">
        <Image
          src="/images/hero.webp"
          alt=""
          fill
          preload
          sizes="100vw"
          className="-z-10 object-cover object-[74%_100%] sm:object-bottom"
        />
        <div className="container-page flex min-h-[min(46rem,calc(100dvh-4.5rem))] flex-col justify-start pt-16 pb-80 sm:pt-24 lg:pt-32">
          <h1 className="heading-display max-w-2xl text-[2.6rem] sm:text-6xl lg:text-7xl">
            Find Your Calm. Discover Your Balance.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed">
            Guided meditations, breathing exercises and sleep sounds. Free to use, and quiet by
            design.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-[#2f4a3c] text-[#fbfaf5] hover:bg-[#3b5b4a]">
              <Link href="/meditations/first-quiet-minutes">Start Meditating</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-[#2f4a3c]/30 bg-[#fffefb]/85 text-[#22332a] hover:bg-[#fffefb]"
            >
              <Link href="/meditations">Explore Meditations</Link>
            </Button>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="container-page pt-20">
          <SectionHeading title="A good place to begin" href="/meditations" link="All meditations">
            Sessions we&apos;d hand to a friend. Pick whichever sounds like today.
          </SectionHeading>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((m) => (
              <MeditationCard key={m.id} meditation={m} />
            ))}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section className="container-page pt-24">
          <SectionHeading title="What do you need right now?" />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/meditations?category=${c.id}`}
                  className="group relative flex aspect-5/3 items-end overflow-hidden rounded-3xl"
                >
                  <Artwork
                    src={c.imageURL}
                    sizes="(min-width: 1024px) 290px, (min-width: 640px) 30vw, 46vw"
                    className="transition-transform duration-700 group-hover:scale-105"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-linear-to-t from-[#101a15]/80 via-[#101a15]/20 to-transparent"
                  />
                  <span className="relative p-4 font-semibold text-white">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-24 bg-muted/70 py-20">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="heading-display text-3xl sm:text-4xl">
              Why people keep coming back to it
            </h2>
            <p className="mt-4 text-muted-foreground">
              Mindfulness is ordinary attention, practised kindly. It won&apos;t fix everything, and
              it works best a little at a time.
            </p>
          </div>
          <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon aria-hidden className="size-6 text-sage-strong" strokeWidth={1.75} />
                <h3 className="mt-3 font-bold">{title}</h3>
                <p className="mt-1.5 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {programs.length > 0 && (
        <section className="container-page pt-24">
          <SectionHeading title="Programs to follow" href="/programs" link="All programs">
            A small step each day, already chosen for you.
          </SectionHeading>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {programs.slice(0, 3).map((p) => (
              <ProgramCard key={p.id} program={p} />
            ))}
          </div>
        </section>
      )}

      <section className="container-page pt-24">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-lavender p-8 text-lavender-foreground sm:p-12 md:grid-cols-2">
          <div>
            <h2 className="heading-display text-3xl sm:text-4xl">One minute is enough to start</h2>
            <p className="mt-4 max-w-md">
              Follow a circle as it grows and shrinks, and let your breath match it. Five patterns,
              or set your own.
            </p>
            <Button asChild className="mt-7">
              <Link href="/breathing">Try a breathing exercise</Link>
            </Button>
          </div>
          <div
            aria-hidden
            className="mx-auto grid size-56 place-items-center rounded-full bg-lavender-foreground/8 sm:size-64"
          >
            <div className="grid size-3/4 place-items-center rounded-full bg-lavender-foreground/10">
              <div className="grid size-2/3 dark:text-foreground place-items-center rounded-full bg-lavender-foreground/15 font-serif text-xl">
                Breathe in
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page pt-6">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#141f33] text-[#f3efe2]">
          <Image
            src="/images/sleep.webp"
            alt=""
            fill
            sizes="(min-width: 1216px) 1136px, 92vw"
            className="-z-10 object-cover"
          />
          <div className="max-w-lg p-8 py-16 sm:p-12 sm:py-24">
            <h2 className="heading-display text-3xl sm:text-4xl">For the end of the day</h2>
            <p className="mt-4">
              Bedtime stories, rain, slow music and a timer that turns it all off once you&apos;re
              asleep.
            </p>
            <Button asChild className="mt-7 bg-[#f3efe2] text-[#141f33] hover:bg-white">
              <Link href="/sleep">Go to sleep sounds</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container-page py-24 text-center">
        <h2 className="text-sm font-semibold text-muted-foreground">A thought for today</h2>
        <blockquote className="heading-display mx-auto mt-4 max-w-3xl text-3xl text-balance sm:text-4xl">
          {inspiration}
        </blockquote>
      </section>

      <section className="container-page">
        <SectionHeading title="How it might fit your life">
          Sample reflections written by our team to show different ways of using Stillgrove. These
          aren&apos;t customer reviews.
        </SectionHeading>
        <div className="grid gap-6 md:grid-cols-3">
          {REFLECTIONS.map((r) => (
            <figure
              key={r.who}
              className="flex flex-col justify-between rounded-3xl border bg-card p-7"
            >
              <blockquote className="font-serif text-xl leading-relaxed">{r.text}</blockquote>
              <figcaption className="mt-6 text-sm text-muted-foreground">
                {r.who} (illustrative)
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
