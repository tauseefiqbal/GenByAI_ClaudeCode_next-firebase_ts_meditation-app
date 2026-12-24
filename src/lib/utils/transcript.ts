import type { TranscriptCue } from "@/types";
import { formatClock } from "./index";

export function formatTranscript(cues: TranscriptCue[]) {
  return cues.map((c) => `${formatClock(c.at)} ${c.text}`).join("\n");
}

/** One cue per line: "1:05 Breathe out slowly." Returns the first bad line instead of guessing. */
export function parseTranscript(text: string): { cues: TranscriptCue[]; badLine: number | null } {
  const cues: TranscriptCue[] = [];
  const lines = text.split(/\r?\n/);
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) continue;
    const match = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)\s+(.+)$/.exec(line);
    if (!match) return { cues, badLine: i + 1 };
    cues.push({
      at: Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]),
      text: match[4]!,
    });
  }
  return { cues: cues.sort((a, b) => a.at - b.at), badLine: null };
}
