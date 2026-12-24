import { describe, expect, it } from "vitest";
import {
  contactSchema,
  journalSchema,
  programSchema,
  publishableMeditationSchema,
  registerSchema,
  remindersSchema,
} from "@/lib/validations";
import { parseTags, searchTokens } from "@/lib/utils/journal";
import { parseTranscript, formatTranscript } from "@/lib/utils/transcript";
import { toggleDay } from "@/lib/utils/programs";
import { formatClock, safeNextPath, slugify } from "@/lib/utils";

const account = {
  firstName: "Sam",
  lastName: "Lee",
  email: "sam@example.com",
  password: "calm-water-1",
  confirmPassword: "calm-water-1",
  acceptTerms: true,
};
const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.error?.issues.map((i) => i.path.join(".")) ?? [];

describe("forms", () => {
  it("accepts a valid registration and rejects each mistake", () => {
    expect(registerSchema.safeParse(account).success).toBe(true);
    expect(paths(registerSchema.safeParse({ ...account, confirmPassword: "other" }))).toContain(
      "confirmPassword",
    );
    expect(
      paths(registerSchema.safeParse({ ...account, password: "short", confirmPassword: "short" })),
    ).toContain("password");
    expect(paths(registerSchema.safeParse({ ...account, acceptTerms: false }))).toContain(
      "acceptTerms",
    );
    expect(paths(registerSchema.safeParse({ ...account, email: "nope" }))).toContain("email");
    expect(paths(registerSchema.safeParse({ ...account, firstName: "   " }))).toContain(
      "firstName",
    );
  });
  it("rejects a filled honeypot", () => {
    const message = {
      name: "A",
      email: "a@b.co",
      subject: "Hello",
      message: "Long enough message",
    };
    expect(contactSchema.safeParse(message).success).toBe(true);
    expect(contactSchema.safeParse({ ...message, website: "spam" }).success).toBe(false);
  });
  it("limits journal tags and reminder times", () => {
    expect(
      journalSchema.safeParse({
        title: "T",
        content: "C",
        mood: "happy",
        tags: Array(11).fill("x"),
      }).success,
    ).toBe(false);
    expect(
      remindersSchema.safeParse({
        remindersEnabled: true,
        reminderTime: "24:00",
        frequency: "daily",
      }).success,
    ).toBe(false);
  });
  it("needs media to publish a meditation but not to save a draft", () => {
    const draft = {
      title: "T",
      slug: "t",
      shortDescription: "s",
      description: "d",
      kind: "guided",
      audioMode: "track",
      duration: 60,
      categoryId: "c",
      instructorId: "i",
      difficulty: "beginner",
      recommendedFor: "",
      benefits: [],
      tags: [],
      transcript: [],
      thumbnailURL: "",
      audioURL: "",
      isFeatured: false,
      isPublished: false,
    };
    expect(publishableMeditationSchema.safeParse(draft).success).toBe(true);
    expect(paths(publishableMeditationSchema.safeParse({ ...draft, isPublished: true }))).toEqual([
      "audioURL",
      "thumbnailURL",
    ]);
    expect(
      publishableMeditationSchema.safeParse({ ...draft, audioURL: "javascript:alert(1)" }).success,
    ).toBe(false);
  });
  it("won't publish a program with an empty day", () => {
    const p = {
      title: "T",
      slug: "t",
      description: "d",
      thumbnailURL: "",
      difficulty: "beginner",
      categoryId: "c",
      isPublished: true,
      days: [{ title: "One", description: "", meditationIds: [], exerciseIds: [] }],
    };
    expect(programSchema.safeParse(p).success).toBe(false);
    expect(programSchema.safeParse({ ...p, isPublished: false }).success).toBe(true);
  });
});

describe("helpers", () => {
  it("only redirects within the site", () => {
    expect(safeNextPath("/journal?x=1")).toBe("/journal?x=1");
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "", null])
      expect(safeNextPath(bad)).toBe("/dashboard");
  });
  it("formats and slugs", () => {
    expect([formatClock(65), formatClock(3725), formatClock(NaN)]).toEqual([
      "1:05",
      "1:02:05",
      "0:00",
    ]);
    expect(slugify("  Café & Calm! ")).toBe("cafe-calm");
  });
  it("indexes journal words and cleans tags", () => {
    expect(searchTokens("Grateful, GRATEFUL día", "a tea")).toEqual(["grateful", "día", "tea"]);
    expect(parseTags("#Rest, rest, , Work ")).toEqual(["rest", "work"]);
  });
  it("round-trips transcripts and reports bad lines", () => {
    const text = "0:04 Welcome.\n1:05 Breathe out.\n1:00:00 The end.";
    const { cues } = parseTranscript(text);
    expect(cues.map((c) => c.at)).toEqual([4, 65, 3600]);
    expect(formatTranscript(cues)).toBe(text);
    expect(parseTranscript("0:04 ok\nno time here").badLine).toBe(2);
  });
  it("moves a program forward to the first unfinished day", () => {
    expect(toggleDay({ completedDays: [1, 3] }, 2, 4)).toEqual({
      completedDays: [1, 2, 3],
      currentDay: 4,
      status: "active",
    });
    expect(toggleDay({ completedDays: [1, 2] }, 3, 3)).toMatchObject({ status: "completed" });
    expect(toggleDay({ completedDays: [1, 2, 3] }, 2, 3)).toMatchObject({
      currentDay: 2,
      status: "active",
    });
  });
});
