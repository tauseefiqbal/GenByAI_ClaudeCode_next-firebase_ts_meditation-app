"use client";

import Image from "next/image";
import { Dialog } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  MessageCircle,
  Moon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Square,
  Volume1,
  VolumeX,
} from "lucide-react";
import { FavoriteButton } from "@/components/meditation/favorite-button";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Slider } from "@/components/ui/slider";
import { useEffect, useState } from "react";
import { usePlayer } from "@/hooks/use-player";
import { cn, formatClock } from "@/lib/utils";

const SLEEP_OPTIONS = [5, 10, 15, 30, 45, 60];
const RATES = [0.75, 1, 1.25, 1.5];

function ToggleButton({ large }: { large?: boolean }) {
  const status = usePlayer((s) => s.status);
  const toggle = usePlayer((s) => s.toggle);
  const active = status === "playing" || status === "loading";
  const Icon = status === "loading" ? LoaderCircle : active ? Pause : Play;
  return (
    <Button
      size="icon"
      onClick={toggle}
      aria-label={status === "error" ? "Try again" : active ? "Pause" : "Play"}
      className={cn(large && "size-18 [&_svg]:size-7")}
    >
      <Icon className={cn("fill-current", status === "loading" && "animate-spin fill-none")} />
    </Button>
  );
}

function SeekBar() {
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const seek = usePlayer((s) => s.seek);
  const [dragging, setDragging] = useState<number | null>(null);
  const shown = dragging ?? position;
  return (
    <div>
      <Slider
        label="Playback position"
        value={[shown]}
        max={Math.max(1, duration)}
        step={1}
        valueText={`${formatClock(shown)} of ${formatClock(duration)}`}
        onValueChange={([v]) => setDragging(v ?? 0)}
        onValueCommit={([v]) => {
          seek(v ?? 0);
          setDragging(null);
        }}
      />
      <div className="mt-1 flex justify-between text-sm text-muted-foreground tabular-nums">
        <span data-testid="player-position">{formatClock(shown)}</span>
        <span>{formatClock(duration)}</span>
      </div>
    </div>
  );
}

function SleepTimer() {
  const sleepAt = usePlayer((s) => s.sleepAt);
  const setSleepTimer = usePlayer((s) => s.setSleepTimer);
  const [now, setNow] = useState(() => Date.now());
  const [choice, setChoice] = useState("");
  useEffect(() => {
    if (sleepAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sleepAt]);
  return (
    <label className="block text-sm font-semibold">
      <span className="mb-1.5 flex items-center gap-1.5">
        <Moon aria-hidden className="size-4" /> Sleep timer
        {sleepAt !== null && (
          <span className="ml-auto font-medium text-muted-foreground tabular-nums">
            {formatClock(Math.max(0, (sleepAt - now) / 1000))} left
          </span>
        )}
      </span>
      <Select
        value={sleepAt === null ? "" : choice}
        onChange={(e) => {
          setChoice(e.target.value);
          setNow(Date.now());
          setSleepTimer(e.target.value ? Number(e.target.value) : null);
        }}
      >
        <option value="">Off</option>
        {SLEEP_OPTIONS.map((m) => (
          <option key={m} value={m}>
            {m} minutes
          </option>
        ))}
      </Select>
    </label>
  );
}

function FullPlayer() {
  const s = usePlayer();
  const { track } = s;
  if (!track) return null;
  const cue = s.cues[s.cueIndex];
  return (
    <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col justify-center gap-8 px-6 pt-20 pb-10 md:flex-row md:items-center md:gap-14">
      <div className="relative mx-auto aspect-square w-full max-w-[min(20rem,38dvh)] shrink-0 overflow-hidden rounded-[2rem] bg-sage shadow-soft md:max-w-sm">
        {track.thumbnailURL && (
          <Image src={track.thumbnailURL} alt="" fill sizes="384px" className="object-cover" />
        )}
      </div>
      <div className="w-full min-w-0">
        <Dialog.Title className="heading-display text-3xl sm:text-4xl">{track.title}</Dialog.Title>
        <p className="mt-2 text-muted-foreground">
          {track.categoryName} with {track.instructorName}
        </p>

        {s.cues.length > 0 && (
          <div className="mt-5 min-h-20 rounded-2xl bg-lavender px-5 py-4 text-lavender-foreground">
            <AnimatePresence mode="wait">
              <motion.p
                key={s.cueIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="font-serif text-lg leading-relaxed"
                data-testid="caption"
              >
                {cue?.text ?? "Settle in. Guidance will begin shortly."}
              </motion.p>
            </AnimatePresence>
          </div>
        )}
        {s.status === "error" && (
          <p role="alert" className="mt-5 font-medium text-destructive">
            The audio stopped loading. Check your connection, then try again.
          </p>
        )}
        {s.status === "ended" && (
          <p role="status" className="mt-5 font-serif text-lg">
            Session complete. Take a moment before you move on.
          </p>
        )}

        <div className="mt-6">
          <SeekBar />
        </div>
        <div className="mt-4 flex items-center justify-center gap-2 sm:gap-4">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Repeat"
            aria-pressed={s.repeat}
            onClick={() => s.setRepeat(!s.repeat)}
            className={cn(s.repeat && "bg-sage text-sage-foreground")}
          >
            <Repeat />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back 15 seconds"
            onClick={() => s.skip(-15)}
          >
            <RotateCcw />
          </Button>
          <ToggleButton large />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Forward 15 seconds"
            onClick={() => s.skip(15)}
          >
            <RotateCw />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Stop" onClick={s.stop}>
            <Square />
          </Button>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <SleepTimer />
          <label className="block text-sm font-semibold">
            <span className="mb-1.5 block">Speed</span>
            <Select value={s.rate} onChange={(e) => s.setRate(Number(e.target.value))}>
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r === 1 ? "Normal" : `${r}×`}
                </option>
              ))}
            </Select>
          </label>
          <div className="flex items-center gap-3">
            {s.volume === 0 ? (
              <VolumeX aria-hidden className="size-5" />
            ) : (
              <Volume1 aria-hidden className="size-5" />
            )}
            <Slider
              label="Volume"
              value={[Math.round(s.volume * 100)]}
              max={100}
              step={5}
              valueText={`${Math.round(s.volume * 100)}%`}
              onValueChange={([v]) => s.setVolume((v ?? 0) / 100)}
            />
          </div>
          <div className="flex items-center gap-1 sm:justify-end">
            {s.cues.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                aria-pressed={s.voice}
                onClick={() => s.setVoice(!s.voice)}
              >
                <MessageCircle /> Voice {s.voice ? "on" : "off"}
              </Button>
            )}
            <FavoriteButton meditationId={track.id} title={track.title} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlayerDock() {
  const track = usePlayer((s) => s.track);
  const status = usePlayer((s) => s.status);
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const expanded = usePlayer((s) => s.expanded);
  const { setExpanded, stop } = usePlayer.getState();
  if (!track) return null;

  return (
    <>
      {/* Keeps the end of every page reachable above the fixed bar. */}
      <div aria-hidden className="h-24" />
      <motion.section
        aria-label="Audio player"
        initial={{ y: 96 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <div aria-hidden className="h-1 bg-foreground/10">
          <div
            className="h-full bg-sage-strong"
            style={{ width: `${duration ? (position / duration) * 100 : 0}%` }}
          />
        </div>
        <div className="container-page flex h-19 items-center gap-3">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`Open full player for ${track.title}`}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-2 text-left"
          >
            <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-sage">
              {track.thumbnailURL && (
                <Image src={track.thumbnailURL} alt="" fill sizes="48px" className="object-cover" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{track.title}</span>
              <span className="block truncate text-sm text-muted-foreground tabular-nums">
                {status === "error"
                  ? "Couldn't load audio"
                  : status === "ended"
                    ? "Session complete"
                    : `${formatClock(position)} / ${formatClock(duration)}`}
              </span>
            </span>
          </button>
          <ToggleButton />
          <Button variant="ghost" size="icon" aria-label="Stop and close player" onClick={stop}>
            <Square />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Expand player"
            onClick={() => setExpanded(true)}
            className="hidden sm:inline-flex"
          >
            <ChevronUp />
          </Button>
        </div>
      </motion.section>

      <Dialog.Root open={expanded} onOpenChange={setExpanded}>
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 overflow-y-auto bg-background data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-8"
          >
            <Dialog.Close asChild>
              <Button variant="ghost" className="absolute top-4 left-4">
                <ChevronDown /> Minimize
              </Button>
            </Dialog.Close>
            <FullPlayer />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
