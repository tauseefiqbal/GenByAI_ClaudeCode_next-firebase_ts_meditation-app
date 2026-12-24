import type { BreathingTechnique } from "@/lib/utils/breathing";

export const BREATHING_TECHNIQUES: BreathingTechnique[] = [
  {
    id: "box",
    name: "Box Breathing",
    tagline: "Steady and even",
    description:
      "Four equal sides, like tracing a square. A good choice when you want to feel collected before something that matters.",
    pattern: { inhale: 4, hold: 4, exhale: 4, rest: 4 },
    steps: [
      "Breathe in through your nose for four.",
      "Hold gently, without tensing your throat.",
      "Breathe out slowly for four.",
      "Rest with empty lungs for four, then begin again.",
    ],
  },
  {
    id: "4-7-8",
    name: "4-7-8 Breathing",
    tagline: "A long, slow release",
    description:
      "A short inhale, a longer pause and an unhurried exhale. Many people like it at the end of the day.",
    pattern: { inhale: 4, hold: 7, exhale: 8, rest: 0 },
    steps: [
      "Breathe in quietly through your nose for four.",
      "Hold for seven. Shorten this if it feels like a strain.",
      "Breathe out through your mouth for eight.",
    ],
  },
  {
    id: "deep",
    name: "Deep Breathing",
    tagline: "Fill from the belly up",
    description:
      "Slow, full breaths that start low in the belly. The simplest place to begin if breathing practice is new to you.",
    pattern: { inhale: 5, hold: 2, exhale: 6, rest: 0 },
    steps: [
      "Rest a hand on your belly and let it rise as you breathe in for five.",
      "Pause for two.",
      "Let the breath fall out for six and feel your belly soften.",
    ],
  },
  {
    id: "equal",
    name: "Equal Breathing",
    tagline: "In and out, the same",
    description:
      "Matching the length of each inhale and exhale gives a wandering mind something simple to follow.",
    pattern: { inhale: 5, hold: 0, exhale: 5, rest: 0 },
    steps: [
      "Breathe in through your nose for five.",
      "Breathe out through your nose for five.",
      "Keep the turn between breaths smooth.",
    ],
  },
  {
    id: "relaxation",
    name: "Relaxation Breathing",
    tagline: "Exhale longer than you inhale",
    description:
      "A soft inhale and an exhale half as long again. Let your shoulders drop a little further with each one.",
    pattern: { inhale: 4, hold: 0, exhale: 6, rest: 1 },
    steps: [
      "Breathe in for four.",
      "Breathe out for six, as if fogging a window.",
      "Wait a moment before the next breath arrives.",
    ],
  },
];
