export type BreathPhaseName = "inhale" | "hold" | "exhale" | "rest";

/** Seconds for each phase: inhale, hold, exhale, rest (hold after exhaling). */
export interface BreathPattern {
  inhale: number;
  hold: number;
  exhale: number;
  rest: number;
}

export interface BreathingTechnique {
  id: string;
  name: string;
  tagline: string;
  description: string;
  pattern: BreathPattern;
  steps: string[];
}

export const PHASE_LIMITS = {
  inhale: { min: 2, max: 10 },
  hold: { min: 0, max: 10 },
  exhale: { min: 2, max: 12 },
  rest: { min: 0, max: 10 },
} as const satisfies Record<BreathPhaseName, { min: number; max: number }>;

const ORDER: BreathPhaseName[] = ["inhale", "hold", "exhale", "rest"];

export function cycleSeconds(p: BreathPattern) {
  return p.inhale + p.hold + p.exhale + p.rest;
}

/** Round up to whole cycles so a session never stops halfway through a breath. */
export function sessionSeconds(p: BreathPattern, minutes: number) {
  const cycle = cycleSeconds(p);
  return cycle > 0 ? Math.ceil((minutes * 60) / cycle) * cycle : 0;
}

export interface BreathState {
  phase: BreathPhaseName;
  /** Whole seconds left in this phase, counting down to 1. */
  countdown: number;
  phaseSeconds: number;
  /** Completed cycles. */
  cycles: number;
  remaining: number;
  done: boolean;
}

/** Everything the UI shows is a pure function of elapsed time. */
export function breathStateAt(p: BreathPattern, elapsed: number, total: number): BreathState {
  const cycle = cycleSeconds(p);
  if (cycle <= 0 || elapsed >= total) {
    return {
      phase: "exhale",
      countdown: 0,
      phaseSeconds: p.exhale,
      cycles: cycle > 0 ? Math.floor(total / cycle) : 0,
      remaining: 0,
      done: true,
    };
  }
  const cycles = Math.floor(elapsed / cycle);
  let offset = elapsed - cycles * cycle;
  let phase: BreathPhaseName = "inhale";
  for (const name of ORDER) {
    if (offset < p[name]) {
      phase = name;
      break;
    }
    offset -= p[name];
  }
  return {
    phase,
    countdown: Math.max(1, Math.ceil(p[phase] - offset)),
    phaseSeconds: p[phase],
    cycles,
    remaining: Math.ceil(total - elapsed),
    done: false,
  };
}
