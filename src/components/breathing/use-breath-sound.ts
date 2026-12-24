"use client";

import { useCallback, useEffect, useRef } from "react";
import type { BreathPhaseName } from "@/lib/utils/breathing";

const TONES: Record<BreathPhaseName | "done", number> = {
  inhale: 396,
  hold: 330,
  exhale: 264,
  rest: 220,
  done: 528,
};

/** A soft bell at each change of phase, generated on the fly. First called from the Start tap. */
export function useBreathSound() {
  const context = useRef<AudioContext | null>(null);
  useEffect(() => () => void context.current?.close(), []);
  return useCallback((tone: keyof typeof TONES) => {
    try {
      const ctx = (context.current ??= new AudioContext());
      if (ctx.state === "suspended") void ctx.resume();
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);
      gain.connect(ctx.destination);
      for (const ratio of [1, 2.01]) {
        const osc = ctx.createOscillator();
        osc.frequency.value = TONES[tone] * ratio;
        osc.connect(gain);
        osc.start();
        osc.stop(ctx.currentTime + 1.9);
      }
    } catch {
      // No audio device: the circle and countdown still guide the breath.
    }
  }, []);
}
