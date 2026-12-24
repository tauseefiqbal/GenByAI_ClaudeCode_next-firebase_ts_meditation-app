import { describe, expect, it } from "vitest";
import { BREATHING_TECHNIQUES } from "@/lib/constants/breathing";
import {
  breathStateAt,
  PHASE_LIMITS,
  sessionSeconds,
  type BreathPhaseName,
} from "@/lib/utils/breathing";

const box = { inhale: 4, hold: 4, exhale: 4, rest: 4 };

describe("breathing timing", () => {
  it.each([
    [0, "inhale", 4],
    [3.9, "inhale", 1],
    [4, "hold", 4],
    [8, "exhale", 4],
    [12, "rest", 4],
    [16, "inhale", 4],
  ] as const)("at %ss is %s with %s left", (t, phase, countdown) => {
    expect(breathStateAt(box, t, 64)).toMatchObject({ phase, countdown, done: false });
  });
  it("skips phases of zero length", () => {
    const p = { inhale: 5, hold: 0, exhale: 5, rest: 0 };
    expect(breathStateAt(p, 5, 60).phase).toBe("exhale");
    expect(breathStateAt(p, 10, 60)).toMatchObject({ phase: "inhale", cycles: 1 });
  });
  it("rounds up to whole breaths", () => {
    expect(sessionSeconds(box, 1)).toBe(64);
    expect(sessionSeconds({ inhale: 4, hold: 7, exhale: 8, rest: 0 }, 1)).toBe(76);
  });
  it("finishes with a full count", () => {
    expect(breathStateAt(box, 64, 64)).toMatchObject({ done: true, cycles: 4, remaining: 0 });
  });
  it("doesn't divide by zero", () => {
    expect(breathStateAt({ inhale: 0, hold: 0, exhale: 0, rest: 0 }, 1, 60).done).toBe(true);
  });
  it("ships techniques within the adjustable limits", () => {
    for (const t of BREATHING_TECHNIQUES)
      for (const [name, value] of Object.entries(t.pattern)) {
        const { min, max } = PHASE_LIMITS[name as BreathPhaseName];
        expect(value).toBeGreaterThanOrEqual(min);
        expect(value).toBeLessThanOrEqual(max);
      }
  });
});
