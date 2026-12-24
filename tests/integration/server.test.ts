import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { profile, PROJECT } from "./helpers";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
  unstable_cache: (fn: unknown) => fn,
}));

import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { getHistory, getStats, saveSession, startSession } from "@/server/activity";
import { getSessionUser } from "@/server/auth";
import { deleteCategory, saveCategory, saveMeditation, saveProgram } from "@/actions/admin";
import { sendContactMessage } from "@/actions/contact";
import { DELETE, POST } from "@/app/api/auth/session/route";
import { POST as activity } from "@/app/api/activity/route";

const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const origin = {
  origin: "http://localhost:3210",
  host: "localhost:3210",
  "content-type": "application/json",
};
const request = (body: unknown, method = "POST", headers: Record<string, string> = origin) =>
  new Request("http://localhost:3210/api", {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

async function signUp(claims?: object) {
  const email = `${randomUUID()}@example.com`;
  const user = await adminAuth().createUser({
    email,
    password: "calm-water-1",
    emailVerified: Boolean(claims),
    displayName: "Ada Moss",
  });
  if (claims) await adminAuth().setCustomUserClaims(user.uid, claims);
  return { uid: user.uid, email, idToken: await token(email) };
}
async function token(email: string) {
  const r = await fetch(`${AUTH}/accounts:signInWithPassword?key=demo`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer owner" },
    body: JSON.stringify({
      email,
      password: "calm-water-1",
      returnSecureToken: true,
      targetProjectId: PROJECT,
    }),
  });
  return ((await r.json()) as { idToken: string }).idToken;
}
async function signIn(claims?: object) {
  const user = await signUp(claims);
  expect((await POST(request({ idToken: user.idToken, timezone: "Asia/Tokyo" }))).status).toBe(200);
  return user;
}

beforeEach(async () => {
  jar.clear();
  await Promise.all([
    adminDb().doc("categories/rest").set({ name: "Rest", slug: "rest", displayOrder: 1 }),
    adminDb().doc("instructors/maya").set({ name: "Maya" }),
    adminDb()
      .doc("meditations/quiet")
      .set({ title: "Quiet", slug: "quiet", categoryId: "rest", duration: 600, isPublished: true }),
    adminDb().doc("meditations/hidden").set({
      title: "Hidden",
      slug: "hidden",
      categoryId: "rest",
      duration: 600,
      isPublished: false,
    }),
  ]);
});

describe("sessions", () => {
  it("creates a cookie and a profile, then signs out for good", async () => {
    const { uid } = await signIn();
    expect(await getSessionUser()).toMatchObject({ uid, isAdmin: false });
    const doc = await adminDb().doc(`users/${uid}`).get();
    expect(doc.data()).toMatchObject({
      firstName: "Ada",
      lastName: "Moss",
      role: "user",
      timezone: "Asia/Tokyo",
    });

    const stolen = jar.get("__session")!;
    await new Promise((r) => setTimeout(r, 1100)); // Revocation has one-second resolution.
    await DELETE(request(undefined, "DELETE"));
    expect(jar.size).toBe(0);
    jar.set("__session", stolen);
    expect(await getSessionUser()).toBeNull();
  });
  it("rejects other origins, bad tokens and disabled accounts", async () => {
    const { uid, idToken } = await signUp();
    expect(
      (await POST(request({ idToken }, "POST", { ...origin, origin: "https://evil.test" }))).status,
    ).toBe(403);
    expect((await POST(request({ idToken: "nonsense" }))).status).toBe(401);
    expect((await POST(request({}))).status).toBe(400);
    await POST(request({ idToken }));
    expect(await getSessionUser()).not.toBeNull();
    await adminAuth().updateUser(uid, { disabled: true });
    expect(await getSessionUser()).toBeNull();
  });
  it("trusts the admin claim only with a confirmed email", async () => {
    const { uid } = await signIn({ admin: true });
    expect(await getSessionUser()).toMatchObject({ isAdmin: true });
    await adminDb().doc(`users/${uid}`).update({ role: "admin" });
    jar.clear();
    const other = await signIn();
    await adminDb().doc(`users/${other.uid}`).update({ role: "admin" });
    expect(await getSessionUser()).toMatchObject({ isAdmin: false });
  });
});

describe("activity", () => {
  async function begin(uid: string, minutesAgo: number, itemId = "quiet") {
    const sessionId = randomUUID();
    await startSession(uid, { sessionId, kind: "meditation", itemId });
    await adminDb()
      .doc(`users/${uid}/meditationSessions/${sessionId}`)
      .update({ startedAt: Timestamp.fromMillis(Date.now() - minutesAgo * 60_000) });
    return sessionId;
  }
  const finish = (sessionId: string) => ({
    sessionId,
    listenedSeconds: 600,
    position: 600,
    final: true,
  });

  it("counts a completed session exactly once, even when requests repeat in parallel", async () => {
    const uid = randomUUID();
    await adminDb().doc(`users/${uid}`).set(profile(uid));
    const id = await begin(uid, 15);
    const results = await Promise.all([1, 2, 3, 4].map(() => saveSession(uid, finish(id))));
    expect(results.every((r) => r.status === "completed")).toBe(true);
    expect(await getStats(uid)).toMatchObject({
      totalSeconds: 600,
      completedSessions: 1,
      currentStreak: 1,
      activeDays: 1,
      categorySeconds: { rest: 600 },
    });
    const days = await adminDb().collection(`users/${uid}/dailyActivity`).get();
    expect(days.docs.map((d) => d.data())).toMatchObject([{ seconds: 600, sessions: 1 }]);
  });
  it("adds only new time on each save, and resumes a partial session", async () => {
    const uid = randomUUID();
    const id = await begin(uid, 15);
    await saveSession(uid, { sessionId: id, listenedSeconds: 120, position: 120, final: false });
    expect(
      await saveSession(uid, { sessionId: id, listenedSeconds: 200, position: 200, final: true }),
    ).toMatchObject({ status: "partial" });
    expect(await getStats(uid)).toMatchObject({
      totalSeconds: 200,
      completedSessions: 0,
      currentStreak: 0,
    });
    expect((await getHistory(uid, { limit: 5 })).sessions[0]).toMatchObject({
      lastPosition: 200,
      completionStatus: "partial",
      title: "Quiet",
      categoryName: "Rest",
    });
    await saveSession(uid, finish(id));
    expect(await getStats(uid)).toMatchObject({
      totalSeconds: 600,
      completedSessions: 1,
      currentStreak: 1,
    });
  });
  it("won't credit time that hasn't passed", async () => {
    const uid = randomUUID();
    const id = await begin(uid, 0);
    expect(await saveSession(uid, finish(id))).toMatchObject({ status: "partial" });
    expect((await getStats(uid)).totalSeconds).toBeLessThan(15);
  });
  it("won't track drafts or accept anonymous requests", async () => {
    await expect(begin(randomUUID(), 1, "hidden")).rejects.toThrow("Unknown meditation");
    expect(
      (
        await activity(
          request({ action: "start", sessionId: "s", kind: "meditation", itemId: "quiet" }),
        )
      ).status,
    ).toBe(401);
  });
  it("limits how many sessions one account can start", async () => {
    const { uid } = await signIn();
    const start = () =>
      activity(
        request({ action: "start", sessionId: randomUUID(), kind: "meditation", itemId: "quiet" }),
      );
    expect((await start()).status).toBe(200);
    const used = await adminDb().collection("rateLimits").where("count", "==", 1).get();
    await Promise.all(used.docs.map((d) => d.ref.update({ count: 120 })));
    expect((await start()).status).toBe(429);
    expect((await adminDb().collection(`users/${uid}/meditationSessions`).get()).size).toBe(1);
  });
  it("pages history newest first", async () => {
    const uid = randomUUID();
    for (const ago of [30, 20, 10]) await begin(uid, ago);
    const first = await getHistory(uid, { limit: 2 });
    const second = await getHistory(uid, { limit: 2, before: first.nextCursor! });
    expect([first.sessions.length, second.sessions.length, second.nextCursor]).toEqual([
      2,
      1,
      null,
    ]);
    expect(first.sessions[0]!.startedAt > first.sessions[1]!.startedAt).toBe(true);
  });
});

describe("contact form", () => {
  it("stores valid messages, drops bots and limits repeats", async () => {
    await adminDb().recursiveDelete(adminDb().collection("rateLimits"));
    await adminDb().recursiveDelete(adminDb().collection("contactMessages"));
    const message = {
      name: "Sam",
      email: "sam@example.com",
      subject: "Hello",
      message: "I like the rain sounds.",
      website: "",
    };
    expect(await sendContactMessage({ ...message, message: "x" })).toMatchObject({ ok: false });
    expect(await sendContactMessage({ ...message, website: "spam" })).toMatchObject({ ok: true });
    for (let i = 0; i < 5; i++)
      expect(await sendContactMessage(message)).toMatchObject({ ok: true });
    expect(await sendContactMessage(message)).toMatchObject({
      ok: false,
      error: expect.stringContaining("an hour"),
    });
    const saved = await adminDb().collection("contactMessages").get();
    expect(saved.size).toBe(5);
    expect(saved.docs[0]!.data()).toMatchObject({ status: "new" });
    expect(saved.docs[0]!.data()).not.toHaveProperty("website");
  });
});

describe("admin actions", () => {
  const category = {
    name: "Calm",
    slug: "calm",
    description: "Calm things",
    imageURL: "",
    displayOrder: 3,
  };
  it("refuse guests and ordinary users", async () => {
    expect(await saveCategory({ id: "calm", isNew: true, value: category })).toMatchObject({
      ok: false,
    });
    await signIn();
    expect(await saveCategory({ id: "calm", isNew: true, value: category })).toMatchObject({
      ok: false,
      error: expect.stringContaining("administrator"),
    });
    expect((await adminDb().doc("categories/calm").get()).exists).toBe(false);
  });
  it("manage categories, protecting ones in use", async () => {
    await signIn({ admin: true });
    expect(await saveCategory({ id: "calm", isNew: true, value: category })).toMatchObject({
      ok: true,
    });
    expect(await saveCategory({ id: "other", isNew: true, value: category })).toMatchObject({
      ok: false,
      error: expect.stringContaining("slug"),
    });
    expect(await deleteCategory({ id: "rest" })).toMatchObject({
      ok: false,
      error: expect.stringContaining("use this category"),
    });
    expect(await deleteCategory({ id: "calm" })).toMatchObject({ ok: true });
  });
  it("save meditations and rebuild program days", async () => {
    await signIn({ admin: true });
    const value = {
      title: "New",
      slug: "new",
      shortDescription: "s",
      description: "d",
      kind: "guided",
      audioMode: "track",
      duration: 60,
      categoryId: "rest",
      instructorId: "maya",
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
    expect(await saveMeditation({ id: "new", isNew: true, value })).toMatchObject({ ok: true });
    expect(
      await saveMeditation({ id: "new", isNew: false, value: { ...value, categoryId: "ghost" } }),
    ).toMatchObject({ ok: false });
    await adminDb().doc("meditations/new").delete();

    const day = (title: string) => ({
      title,
      description: "",
      meditationIds: ["quiet"],
      exerciseIds: [],
    });
    const program = {
      title: "P",
      slug: "p",
      description: "d",
      thumbnailURL: "",
      difficulty: "beginner",
      categoryId: "rest",
      isPublished: true,
      days: [day("a"), day("b"), day("c")],
    };
    await saveProgram({ id: "p", isNew: true, value: program });
    expect(
      await saveProgram({
        id: "p",
        isNew: false,
        value: { ...program, days: [day("c"), day("a")] },
      }),
    ).toMatchObject({ ok: true });
    const days = await adminDb().collection("programs/p/programDays").orderBy("dayNumber").get();
    expect(days.docs.map((d) => d.get("title"))).toEqual(["c", "a"]);
    expect((await adminDb().doc("programs/p").get()).data()).toMatchObject({
      durationDays: 2,
      sessionCount: 2,
    });
    await adminDb().recursiveDelete(adminDb().doc("programs/p"));
  });
});
