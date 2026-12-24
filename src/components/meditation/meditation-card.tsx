import Image from "next/image";
import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/display";
import { DIFFICULTIES } from "@/lib/constants";
import { cn, formatMinutes } from "@/lib/utils";
import type { MeditationSummary } from "@/types";
import type { PlayerTrack } from "@/hooks/use-player";
import { FavoriteButton } from "./favorite-button";
import { PlayButton } from "./play-button";

/** Only what the player needs crosses to the client. */
export function toTrack(m: MeditationSummary): PlayerTrack {
  const {
    id,
    slug,
    title,
    thumbnailURL,
    audioURL,
    audioMode,
    kind,
    duration,
    instructorName,
    categoryName,
  } = m;
  return {
    id,
    slug,
    title,
    thumbnailURL,
    audioURL,
    audioMode,
    kind,
    duration,
    instructorName,
    categoryName,
  };
}

export function Artwork({
  src,
  sizes,
  preload,
  className,
}: {
  src: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  return src ? (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      preload={preload}
      className={cn("object-cover", className)}
    />
  ) : (
    <div className="absolute inset-0 bg-linear-to-br from-sage to-lavender" />
  );
}

export function MeditationCard({
  meditation: m,
  view = "grid",
  heading: Heading = "h3",
}: {
  meditation: MeditationSummary;
  view?: "grid" | "list";
  heading?: "h2" | "h3";
}) {
  const list = view === "list";
  return (
    <article
      className={cn(
        "group relative flex overflow-hidden rounded-3xl border bg-card shadow-soft transition-shadow hover:shadow-[0_10px_40px_-12px_rgb(47_74_60/0.28)]",
        list ? "flex-row" : "flex-col",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-sage",
          list ? "w-28 sm:w-52" : "aspect-3/2",
        )}
      >
        <Artwork
          src={m.thumbnailURL}
          sizes={list ? "208px" : "(min-width: 1024px) 380px, (min-width: 640px) 45vw, 92vw"}
          className="transition-transform duration-700 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{m.categoryName}</Badge>
          <Badge tone="outline">{DIFFICULTIES[m.difficulty]}</Badge>
        </div>
        <Heading className="heading-display mt-3 text-xl">
          <Link href={`/meditations/${m.slug}`} className="rounded-sm after:absolute after:inset-0">
            {m.title}
          </Link>
        </Heading>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{m.shortDescription}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <p className="min-w-0 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <Clock aria-hidden className="size-3.5" />
              {formatMinutes(m.duration)}
            </span>
            <span className="block truncate">with {m.instructorName}</span>
          </p>
          <div className="relative z-10 flex items-center">
            <FavoriteButton meditationId={m.id} title={m.title} />
            <PlayButton track={toTrack(m)} />
          </div>
        </div>
      </div>
    </article>
  );
}
