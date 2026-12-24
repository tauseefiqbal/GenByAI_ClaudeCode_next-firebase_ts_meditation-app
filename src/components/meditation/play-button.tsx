"use client";

import type { ReactNode } from "react";
import { LoaderCircle, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayer, type PlayerTrack, type ResumePoint } from "@/hooks/use-player";
import { cn } from "@/lib/utils";

export function PlayButton({
  track,
  resume,
  label,
  expand = false,
  className,
  variant = "primary",
  size = "lg",
}: {
  track: PlayerTrack;
  resume?: ResumePoint;
  /** Visible text. Without it the button is a round icon. */
  label?: ReactNode;
  expand?: boolean;
  className?: string;
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
}) {
  const isCurrent = usePlayer((s) => s.track?.id === track.id);
  const status = usePlayer((s) => (s.track?.id === track.id ? s.status : "idle"));
  const { play, toggle } = usePlayer.getState();
  const active = status === "playing" || status === "loading";
  const Icon = status === "loading" ? LoaderCircle : active ? Pause : Play;

  return (
    <Button
      variant={variant}
      size={label ? size : "icon"}
      aria-label={
        label ? undefined : `${active ? "Pause" : resume ? "Resume" : "Play"} ${track.title}`
      }
      className={className}
      onClick={() => (isCurrent && status !== "idle" ? toggle() : play(track, { resume, expand }))}
    >
      <Icon
        aria-hidden
        className={cn(
          "fill-current",
          status === "loading" && "animate-spin fill-none",
          !active && "translate-x-px",
        )}
      />
      {label && (active ? "Pause" : status === "paused" ? "Resume" : label)}
    </Button>
  );
}
