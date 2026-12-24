/**
 * Domain types. Dates are ISO strings here because these shapes cross the
 * server/client boundary; Firestore converters turn Timestamps into strings.
 */
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type MeditationKind = "guided" | "sleep" | "story" | "sound" | "music";
/** `track`: the file is the whole session. `loop`: a short seamless bed repeats until `duration`. */
export type AudioMode = "track" | "loop";
export type Mood = "peaceful" | "happy" | "grateful" | "neutral" | "tired" | "anxious" | "sad";

export interface TranscriptCue {
  /** Seconds from the start of the session. */
  at: number;
  text: string;
}

export interface Meditation {
  id: string;
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  thumbnailURL: string;
  audioURL: string;
  audioMode: AudioMode;
  kind: MeditationKind;
  /** Session length in seconds. */
  duration: number;
  categoryId: string;
  instructorId: string;
  difficulty: Difficulty;
  recommendedFor: string;
  benefits: string[];
  tags: string[];
  transcript: TranscriptCue[];
  isFeatured: boolean;
  isPublished: boolean;
  playCount: number;
  createdAt: string;
  updatedAt: string;
}

/** What lists and cards need; keeps transcripts out of catalogue payloads. */
export type MeditationSummary = Omit<Meditation, "transcript" | "description" | "benefits"> & {
  categoryName: string;
  instructorName: string;
};

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageURL: string;
  displayOrder: number;
}

export interface Instructor {
  id: string;
  name: string;
  bio: string;
  photoURL: string;
  credentialsOrDescription: string;
}

export interface Program {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnailURL: string;
  durationDays: number;
  sessionCount: number;
  difficulty: Difficulty;
  categoryId: string;
  isPublished: boolean;
}

export interface ProgramDay {
  dayNumber: number;
  title: string;
  description: string;
  meditationIds: string[];
  exerciseIds: string[];
}

export interface ExerciseStep {
  title: string;
  instruction: string;
  seconds: number;
}

export interface Exercise {
  id: string;
  title: string;
  slug: string;
  summary: string;
  icon: string;
  estimatedMinutes: number;
  displayOrder: number;
  steps: ExerciseStep[];
}

export type ReminderFrequency = "daily" | "weekdays" | "weekends";

export interface NotificationPreferences {
  remindersEnabled: boolean;
  /** 24h local time, "HH:mm". */
  reminderTime: string;
  frequency: ReminderFrequency;
}

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  photoURL: string;
  /** Display only. Authorization always uses the `admin` custom claim. */
  role: "user" | "admin";
  experienceLevel: Difficulty;
  preferredMeditationDuration: number;
  interests: string[];
  dailyGoalMinutes: number;
  timezone: string;
  notificationPreferences: NotificationPreferences;
  createdAt: string;
}

export type SessionKind = "meditation" | "breathing" | "exercise";
export type CompletionStatus = "in_progress" | "partial" | "completed";

export interface SessionRecord {
  id: string;
  kind: SessionKind;
  /** Meditation id, breathing technique id or exercise id. */
  meditationId: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  startedAt: string;
  completedAt: string | null;
  durationSeconds: number;
  lastPosition: number;
  completionStatus: CompletionStatus;
}

export interface DailyActivity {
  /** Calendar day in the user's time zone, "yyyy-MM-dd". */
  date: string;
  seconds: number;
  sessions: number;
}

export interface UserStats {
  totalSeconds: number;
  completedSessions: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  lastActiveDay: string | null;
  categorySeconds: Record<string, number>;
}

export interface UserProgram {
  programId: string;
  startedAt: string;
  completedAt: string | null;
  currentDay: number;
  completedDays: number[];
  status: "active" | "completed";
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: Mood;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "read";
  createdAt: string;
}

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };
