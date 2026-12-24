import { DAILY_INSPIRATION } from "@/lib/constants";
import type { MeditationSummary, UserProfile } from "@/types";

/** Same suggestion all day; favors stated interests, level, length and time of day over repeats. */
export function recommendFor(input: {
  catalog: MeditationSummary[];
  profile: Pick<UserProfile, "interests" | "experienceLevel" | "preferredMeditationDuration">;
  recentIds: string[];
  day: string;
  hour: number;
}): MeditationSummary | null {
  const { catalog, profile, recentIds, day, hour } = input;
  const night = hour >= 21 || hour < 4;
  const recent = new Set(recentIds);
  const daySeed = [...day].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const jitter = (id: string) =>
    ([...id].reduce((s, c) => (s * 33 + c.charCodeAt(0)) >>> 0, daySeed) % 100) / 100;
  const score = (m: MeditationSummary) =>
    (profile.interests.includes(m.categoryId) ? 3 : 0) +
    (m.difficulty === profile.experienceLevel ? 1.5 : 0) +
    (Math.abs(m.duration / 60 - profile.preferredMeditationDuration) <= 5 ? 2 : 0) +
    ((m.kind === "sleep" || m.kind === "story") === night ? 3 : 0) +
    (hour >= 4 && hour < 11 && m.tags.includes("morning") ? 2 : 0) -
    (recent.has(m.id) ? 4 : 0) +
    jitter(m.id) * 2;
  const candidates = catalog.filter((m) => m.kind !== "sound" && m.kind !== "music");
  return candidates.sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** One line per UTC day, in order. */
export function inspirationFor(date: Date) {
  return DAILY_INSPIRATION[Math.floor(date.getTime() / 86_400_000) % DAILY_INSPIRATION.length]!;
}
