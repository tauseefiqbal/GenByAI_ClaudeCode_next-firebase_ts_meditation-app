import { z } from "zod";
import { isValidTimeZone } from "@/lib/utils/dates";

const text = (label: string, max: number, min = 1) =>
  z
    .string()
    .trim()
    .min(
      min,
      min > 1 ? `${label} needs at least ${min} characters.` : `Enter ${label.toLowerCase()}.`,
    )
    .max(max, `${label} can be at most ${max} characters.`);

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/, "Invalid id.");
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.")
  .max(80);
const email = z.email("Enter a valid email address.").max(254);
const difficulty = z.enum(["beginner", "intermediate", "advanced"]);
const mediaURL = z.union([
  z.literal(""),
  z.string().regex(/^\/(?!\/)[^\s]+$/, "Enter a valid URL."),
  z.url({ protocol: /^https?$/, message: "Enter a valid URL." }),
]);

/* Auth ------------------------------------------------------------------- */

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use at most 128 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

export const registerSchema = z
  .object({
    firstName: text("First name", 50),
    lastName: text("Last name", 50),
    email,
    password: passwordSchema,
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v, "Accept the terms to create an account."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don't match.",
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email });

export const createSessionSchema = z.object({
  idToken: z.string().min(1).max(8192),
  timezone: z.string().max(64).refine(isValidTimeZone).catch("UTC"),
  firstName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().max(50).optional(),
});

/* Profile ---------------------------------------------------------------- */

export const profileSchema = z.object({
  firstName: text("First name", 50),
  lastName: z.string().trim().max(50, "Last name can be at most 50 characters."),
  experienceLevel: difficulty,
  preferredMeditationDuration: z.number().int().min(1).max(120),
  interests: z.array(id).max(12),
  dailyGoalMinutes: z.number().int().min(1).max(240),
  timezone: z.string().max(64).refine(isValidTimeZone, "Choose a valid time zone."),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const remindersSchema = z.object({
  remindersEnabled: z.boolean(),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time."),
  frequency: z.enum(["daily", "weekdays", "weekends"]),
});

/* Sessions --------------------------------------------------------------- */

export const startSessionSchema = z.object({
  sessionId: id,
  kind: z.enum(["meditation", "breathing", "exercise"]),
  itemId: id,
  /** Only used for breathing, where the user picks the length. */
  plannedSeconds: z.number().int().min(10).max(3600).optional(),
});
export type StartSessionInput = z.infer<typeof startSessionSchema>;

export const saveSessionSchema = z.object({
  sessionId: id,
  listenedSeconds: z.number().min(0).max(86400),
  position: z.number().min(0).max(86400),
  final: z.boolean(),
});
export type SaveSessionInput = z.infer<typeof saveSessionSchema>;

/* Journal and contact ---------------------------------------------------- */

export const journalSchema = z.object({
  title: text("A title", 120),
  content: text("Something to remember", 10000),
  mood: z.enum(["peaceful", "happy", "grateful", "neutral", "tired", "anxious", "sad"]),
  tags: z.array(z.string().trim().min(1).max(30)).max(10, "Use up to 10 tags."),
});
export type JournalInput = z.infer<typeof journalSchema>;

export const contactSchema = z.object({
  name: text("Your name", 100),
  email,
  subject: text("Subject", 150, 3),
  message: text("Message", 5000, 10),
  /** Honeypot: people never see this field, so it must stay empty. */
  website: z.string().max(0).optional(),
});
export type ContactInput = z.infer<typeof contactSchema>;

/* Admin ------------------------------------------------------------------ */

export const meditationSchema = z.object({
  title: text("A title", 120),
  slug,
  shortDescription: text("A short description", 200),
  description: text("A description", 5000),
  kind: z.enum(["guided", "sleep", "story", "sound", "music"]),
  audioMode: z.enum(["track", "loop"]),
  duration: z.number().int().min(30, "Use at least 30 seconds.").max(14400),
  categoryId: id,
  instructorId: id,
  difficulty,
  recommendedFor: z.string().trim().max(200),
  benefits: z.array(z.string().trim().min(1).max(200)).max(10),
  tags: z.array(z.string().trim().min(1).max(30)).max(12),
  transcript: z
    .array(z.object({ at: z.number().min(0).max(14400), text: z.string().trim().min(1).max(500) }))
    .max(300),
  thumbnailURL: mediaURL,
  audioURL: mediaURL,
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
});
export type MeditationInput = z.infer<typeof meditationSchema>;

/** Publishing needs media; drafts can be saved without it. */
export const publishableMeditationSchema = meditationSchema.superRefine((v, ctx) => {
  if (!v.isPublished) return;
  if (!v.audioURL)
    ctx.addIssue({ code: "custom", path: ["audioURL"], message: "Add audio before publishing." });
  if (!v.thumbnailURL)
    ctx.addIssue({
      code: "custom",
      path: ["thumbnailURL"],
      message: "Add a thumbnail before publishing.",
    });
});

export const categorySchema = z.object({
  name: text("A name", 60),
  slug,
  description: text("A description", 300),
  imageURL: mediaURL,
  displayOrder: z.number().int().min(0).max(999),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const programSchema = z
  .object({
    title: text("A title", 120),
    slug,
    description: text("A description", 2000),
    thumbnailURL: mediaURL,
    difficulty,
    categoryId: id,
    isPublished: z.boolean(),
    days: z
      .array(
        z.object({
          title: text("A day title", 120),
          description: z.string().trim().max(500),
          meditationIds: z.array(id).max(5),
          exerciseIds: z.array(id).max(5),
        }),
      )
      .min(1, "Add at least one day.")
      .max(60),
  })
  .refine(
    (v) => !v.isPublished || v.days.every((d) => d.meditationIds.length + d.exerciseIds.length),
    {
      path: ["days"],
      message: "Give every day at least one activity before publishing.",
    },
  );
export type ProgramInput = z.infer<typeof programSchema>;

export const idSchema = id;
