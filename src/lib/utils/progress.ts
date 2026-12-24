import { format, parseISO, startOfWeek } from "date-fns";
import type { DailyActivity, UserStats } from "@/types";
import { daysBetween, shiftDay } from "./dates";

/**
 * Streak rule: a calendar day, in the user's own time zone, is "active" when at
 * least one session was completed on it. Any number of sessions on the same day
 * counts once. A streak stays alive until a whole day passes with none.
 */

/** Listening to 90% of a session counts as completing it. */
export const COMPLETION_RATIO = 0.9;
export const MAX_PLAYBACK_RATE = 1.5;

export const EMPTY_STATS: UserStats = {
  totalSeconds: 0,
  completedSessions: 0,
  currentStreak: 0,
  longestStreak: 0,
  activeDays: 0,
  lastActiveDay: null,
  categorySeconds: {},
};

export function isSessionComplete(listenedSeconds: number, sessionSeconds: number) {
  return sessionSeconds > 0 && listenedSeconds >= sessionSeconds * COMPLETION_RATIO;
}

/**
 * The client reports how long it listened; the server never credits more than
 * the wall-clock time since the session began, nor more than the session length.
 */
export function creditableSeconds(input: {
  reported: number;
  sessionSeconds: number;
  elapsedMs: number;
}) {
  const possible = Math.ceil((input.elapsedMs / 1000) * MAX_PLAYBACK_RATE) + 5;
  const value = Math.min(input.reported, input.sessionSeconds, possible);
  return Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
}

export function applySession(
  stats: UserStats,
  session: { day: string; seconds: number; completed: boolean; categoryId: string },
): UserStats {
  const next: UserStats = {
    ...stats,
    totalSeconds: stats.totalSeconds + session.seconds,
    completedSessions: stats.completedSessions + (session.completed ? 1 : 0),
    categorySeconds: {
      ...stats.categorySeconds,
      [session.categoryId]: (stats.categorySeconds[session.categoryId] ?? 0) + session.seconds,
    },
  };
  if (!session.completed) return next;

  const last = stats.lastActiveDay;
  const gap = last === null ? null : daysBetween(last, session.day);
  // gap <= 0: this day already counted, or the user travelled west and "today"
  // is now an earlier date. Neither extends nor breaks the streak.
  if (gap !== null && gap <= 0) return next;

  next.currentStreak = gap === 1 ? stats.currentStreak + 1 : 1;
  next.longestStreak = Math.max(stats.longestStreak, next.currentStreak);
  next.activeDays = stats.activeDays + 1;
  next.lastActiveDay = session.day;
  return next;
}

/** The stored streak is only current if the last active day was today or yesterday. */
export function liveStreak(stats: UserStats, today: string) {
  if (!stats.lastActiveDay) return 0;
  return daysBetween(stats.lastActiveDay, today) <= 1 ? stats.currentStreak : 0;
}

export function goalProgress(secondsToday: number, goalMinutes: number) {
  if (goalMinutes <= 0) return 0;
  return Math.min(100, Math.round((secondsToday / (goalMinutes * 60)) * 100));
}

export interface ActivityPoint {
  label: string;
  minutes: number;
  sessions: number;
}

const toMinutes = (seconds: number) => Math.round(seconds / 6) / 10;

function indexByDay(activity: DailyActivity[]) {
  return new Map(activity.map((a) => [a.date, a]));
}

export function dailySeries(activity: DailyActivity[], today: string, days: number) {
  const byDay = indexByDay(activity);
  return Array.from({ length: days }, (_, i): ActivityPoint => {
    const key = shiftDay(today, i - days + 1);
    const a = byDay.get(key);
    return {
      label: format(parseISO(key), days <= 7 ? "EEE" : "MMM d"),
      minutes: toMinutes(a?.seconds ?? 0),
      sessions: a?.sessions ?? 0,
    };
  });
}

function grouped(
  activity: DailyActivity[],
  today: string,
  days: number,
  groupOf: (date: Date) => { key: string; label: string },
) {
  const byDay = indexByDay(activity);
  const groups = new Map<string, { label: string; seconds: number; sessions: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const day = shiftDay(today, -i);
    const { key, label } = groupOf(parseISO(day));
    const g = groups.get(key) ?? { label, seconds: 0, sessions: 0 };
    const a = byDay.get(day);
    g.seconds += a?.seconds ?? 0;
    g.sessions += a?.sessions ?? 0;
    groups.set(key, g);
  }
  return [...groups.values()].map((g): ActivityPoint => ({
    label: g.label,
    minutes: toMinutes(g.seconds),
    sessions: g.sessions,
  }));
}

export function weeklySeries(activity: DailyActivity[], today: string, weeks: number) {
  const monday = startOfWeek(parseISO(today), { weekStartsOn: 1 });
  const days = (weeks - 1) * 7 + daysBetween(format(monday, "yyyy-MM-dd"), today) + 1;
  return grouped(activity, today, days, (d) => {
    const start = startOfWeek(d, { weekStartsOn: 1 });
    return { key: format(start, "yyyy-MM-dd"), label: format(start, "MMM d") };
  });
}

export function monthlySeries(activity: DailyActivity[], today: string, months: number) {
  const t = parseISO(today);
  const first = new Date(t.getFullYear(), t.getMonth() - months + 1, 1);
  const days = daysBetween(format(first, "yyyy-MM-dd"), today) + 1;
  return grouped(activity, today, days, (d) => ({
    key: format(d, "yyyy-MM"),
    label: format(d, "MMM"),
  }));
}

/** Streak length on each of the last `days` days. */
export function streakSeries(activity: DailyActivity[], today: string, days: number) {
  const byDay = indexByDay(activity);
  const active = (key: string) => (byDay.get(key)?.sessions ?? 0) > 0;
  let run = 0;
  // Walk back past the window so a streak already under way starts at its true length.
  let cursor = shiftDay(today, -days);
  while (active(cursor)) {
    run++;
    cursor = shiftDay(cursor, -1);
  }
  return Array.from({ length: days }, (_, i) => {
    const key = shiftDay(today, i - days + 1);
    if (active(key)) run++;
    else if (key !== today) run = 0;
    return { label: format(parseISO(key), "MMM d"), streak: run };
  });
}
