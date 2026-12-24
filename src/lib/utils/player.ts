import type { TranscriptCue } from "@/types";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "ended" | "error";
export type PlayerEvent = "LOAD" | "PLAYING" | "PAUSE" | "WAITING" | "END" | "STOP" | "FAIL";

/** Which events each state accepts. Anything unlisted is ignored, e.g. a late PAUSE after END. */
const TRANSITIONS: Record<PlayerStatus, Partial<Record<PlayerEvent, PlayerStatus>>> = {
  idle: { LOAD: "loading" },
  loading: { LOAD: "loading", PLAYING: "playing", PAUSE: "paused", FAIL: "error", STOP: "idle" },
  playing: {
    LOAD: "loading",
    PAUSE: "paused",
    WAITING: "loading",
    END: "ended",
    FAIL: "error",
    STOP: "idle",
  },
  paused: { LOAD: "loading", PLAYING: "playing", FAIL: "error", STOP: "idle" },
  ended: { LOAD: "loading", PLAYING: "playing", STOP: "idle" },
  error: { LOAD: "loading", STOP: "idle" },
};

export function nextStatus(status: PlayerStatus, event: PlayerEvent): PlayerStatus {
  return TRANSITIONS[status][event] ?? status;
}

/**
 * Seconds of audio played between two readings of `currentTime`. When a looping
 * file wraps, the second reading is smaller than the first.
 */
export function playedBetween(
  previous: number,
  current: number,
  fileSeconds: number,
  loop: boolean,
) {
  const delta = current - previous;
  if (delta >= 0) return delta;
  return loop && Number.isFinite(fileSeconds) ? Math.max(0, fileSeconds - previous + current) : 0;
}

export function clampSeek(position: number, duration: number) {
  return Math.min(Math.max(0, position), Math.max(0, duration - 1));
}

/** Index of the cue on screen at `position`, or -1 before the first. */
export function cueIndexAt(cues: TranscriptCue[], position: number) {
  let index = -1;
  for (let i = 0; i < cues.length && cues[i]!.at <= position; i++) index = i;
  return index;
}

/** Volume multiplier for the last seconds before the sleep timer ends. */
export function fadeFactor(msLeft: number, fadeMs = 12_000) {
  return Math.min(1, Math.max(0, msLeft / fadeMs));
}
