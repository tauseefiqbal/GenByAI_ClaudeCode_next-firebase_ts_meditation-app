import type { Difficulty, MeditationKind, Mood, ReminderFrequency } from "@/types";

export const SITE = {
  name: "Stillgrove",
  tagline: "Find Your Calm. Discover Your Balance.",
  description:
    "Free guided meditations, breathing exercises, sleep sounds and a private journal. No subscription, no noise.",
  url: (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3210").replace(/\/$/, ""),
  contactEmail: "hello@stillgrove.example",
};

export const DIFFICULTIES: Record<Difficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const KINDS: Record<MeditationKind, string> = {
  guided: "Guided meditation",
  sleep: "Sleep meditation",
  story: "Bedtime story",
  sound: "Soundscape",
  music: "Sleep music",
};

export const MOODS: Record<Mood, { label: string; emoji: string }> = {
  peaceful: { label: "Peaceful", emoji: "😌" },
  happy: { label: "Happy", emoji: "🙂" },
  grateful: { label: "Grateful", emoji: "🙏" },
  neutral: { label: "Neutral", emoji: "😐" },
  tired: { label: "Tired", emoji: "🥱" },
  anxious: { label: "Anxious", emoji: "😟" },
  sad: { label: "Sad", emoji: "😔" },
};

export const JOURNAL_PROMPTS = [
  "How are you feeling today?",
  "What are you grateful for?",
  "What made you feel peaceful today?",
  "What would you like to improve tomorrow?",
];

export const GOAL_OPTIONS = [5, 10, 15, 20, 30] as const;
export const DURATION_OPTIONS = [5, 10, 15, 20, 30] as const;

export const FREQUENCIES: Record<ReminderFrequency, string> = {
  daily: "Every day",
  weekdays: "Weekdays",
  weekends: "Weekends",
};

export const DAILY_INSPIRATION = [
  "You don't have to empty your mind. Just notice where it has gone, and come back.",
  "One slow breath is a complete practice.",
  "Rest is not something you earn at the end of the list.",
  "Let the next five minutes be enough.",
  "Whatever today feels like, there is room for it.",
  "Soften your jaw. Lower your shoulders. Begin there.",
  "Beginning again is the whole skill.",
];

export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5;
