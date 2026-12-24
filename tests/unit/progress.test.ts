import { describe, expect, it } from "vitest";
import { dayKey, daysBetween, shiftDay } from "@/lib/utils/dates";
import {
  applySession,
  creditableSeconds,
  dailySeries,
  EMPTY_STATS,
  goalProgress,
  isSessionComplete,
  liveStreak,
  monthlySeries,
  streakSeries,
  weeklySeries,
} from "@/lib/utils/progress";

const complete = (day: string) => ({ day, seconds: 600, completed: true, categoryId: "sleep" });

describe("calendar days", () => {
  it("uses the person's time zone, not UTC", () => {
    const instant = new Date("2026-03-10T03:30:00Z");
    expect(dayKey(instant, "America/New_York")).toBe("2026-03-09");
    expect(dayKey(instant, "Asia/Tokyo")).toBe("2026-03-10");
  });
  it("falls back to UTC for an unknown time zone", () => {
    expect(dayKey(new Date("2026-03-10T03:30:00Z"), "Mars/Base")).toBe("2026-03-10");
  });
  it("counts days across daylight saving changes and leap days", () => {
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
    expect(shiftDay("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("streaks", () => {
  it("starts, extends and restarts", () => {
    let s = applySession(EMPTY_STATS, complete("2026-01-01"));
    s = applySession(s, complete("2026-01-02"));
    expect(s).toMatchObject({ currentStreak: 2, longestStreak: 2, activeDays: 2 });
    s = applySession(s, complete("2026-01-05"));
    expect(s).toMatchObject({ currentStreak: 1, longestStreak: 2, activeDays: 3 });
  });
  it("counts several sessions on one day once", () => {
    const s = [1, 2, 3].reduce((acc) => applySession(acc, complete("2026-01-01")), EMPTY_STATS);
    expect(s).toMatchObject({
      currentStreak: 1,
      activeDays: 1,
      completedSessions: 3,
      totalSeconds: 1800,
    });
  });
  it("adds minutes but not a streak day for an unfinished session", () => {
    const s = applySession(EMPTY_STATS, { ...complete("2026-01-01"), completed: false });
    expect(s).toMatchObject({
      currentStreak: 0,
      activeDays: 0,
      completedSessions: 0,
      totalSeconds: 600,
    });
  });
  it("ignores an earlier date after travelling west", () => {
    const s = applySession(
      applySession(EMPTY_STATS, complete("2026-01-02")),
      complete("2026-01-01"),
    );
    expect(s).toMatchObject({ currentStreak: 1, lastActiveDay: "2026-01-02" });
  });
  it("stays alive through today and lapses after a missed day", () => {
    const s = applySession(EMPTY_STATS, complete("2026-01-01"));
    expect(liveStreak(s, "2026-01-02")).toBe(1);
    expect(liveStreak(s, "2026-01-03")).toBe(0);
  });
  it("tracks time per category", () => {
    expect(applySession(EMPTY_STATS, complete("2026-01-01")).categorySeconds).toEqual({
      sleep: 600,
    });
  });
});

describe("session credit", () => {
  it("completes at 90 percent", () => {
    expect(isSessionComplete(539, 600)).toBe(false);
    expect(isSessionComplete(540, 600)).toBe(true);
    expect(isSessionComplete(0, 0)).toBe(false);
  });
  it("never credits more than real time or the session length", () => {
    expect(creditableSeconds({ reported: 600, sessionSeconds: 600, elapsedMs: 10_000 })).toBe(20);
    expect(creditableSeconds({ reported: 9999, sessionSeconds: 600, elapsedMs: 9_999_000 })).toBe(
      600,
    );
    expect(creditableSeconds({ reported: NaN, sessionSeconds: 600, elapsedMs: 1000 })).toBe(0);
    expect(creditableSeconds({ reported: -5, sessionSeconds: 600, elapsedMs: 1000 })).toBe(0);
  });
  it("caps goal progress at 100", () => {
    expect(goalProgress(300, 10)).toBe(50);
    expect(goalProgress(6000, 10)).toBe(100);
    expect(goalProgress(60, 0)).toBe(0);
  });
});

describe("chart series", () => {
  const activity = [
    { date: "2026-02-27", seconds: 600, sessions: 1 },
    { date: "2026-02-28", seconds: 300, sessions: 1 },
    { date: "2026-03-02", seconds: 60, sessions: 0 },
  ];
  it("fills missing days with zero", () => {
    expect(dailySeries(activity, "2026-03-02", 4).map((d) => d.minutes)).toEqual([10, 5, 0, 1]);
  });
  it("groups by Monday-based week and by month", () => {
    expect(weeklySeries(activity, "2026-03-02", 2).map((d) => d.minutes)).toEqual([15, 1]);
    expect(monthlySeries(activity, "2026-03-02", 2)).toMatchObject([
      { label: "Feb", minutes: 15 },
      { label: "Mar", minutes: 1 },
    ]);
  });
  it("carries a streak in from before the window and doesn't break it for today", () => {
    expect(streakSeries(activity, "2026-02-28", 1)[0]?.streak).toBe(2);
    expect(streakSeries(activity, "2026-03-01", 1)[0]?.streak).toBe(2);
    expect(streakSeries(activity, "2026-03-02", 2).map((d) => d.streak)).toEqual([0, 0]);
  });
});
