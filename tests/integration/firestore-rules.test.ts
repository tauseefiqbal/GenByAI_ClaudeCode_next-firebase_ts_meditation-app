import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { admin, profile, testEnv } from "./helpers";

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await testEnv("demo-stillgrove-rules");
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await Promise.all([
      setDoc(doc(db, "meditations/live"), { title: "Live", isPublished: true }),
      setDoc(doc(db, "meditations/draft"), { title: "Draft", isPublished: false }),
      setDoc(doc(db, "categories/c"), { name: "C" }),
      setDoc(doc(db, "programs/live"), { isPublished: true }),
      setDoc(doc(db, "programs/draft"), { isPublished: false }),
      setDoc(doc(db, "programs/live/programDays/001"), { dayNumber: 1 }),
      setDoc(doc(db, "programs/draft/programDays/001"), { dayNumber: 1 }),
      setDoc(doc(db, "users/alice"), profile("alice")),
      setDoc(
        doc(db, "users/alice/journalEntries/one"),
        entry({ createdAt: new Date(), updatedAt: new Date() }),
      ),
      setDoc(doc(db, "users/alice/userFavorites/live"), {
        meditationId: "live",
        createdAt: new Date(),
      }),
      setDoc(doc(db, "users/alice/meditationSessions/s"), { durationSeconds: 60 }),
      setDoc(doc(db, "users/alice/stats/summary"), { totalSeconds: 60 }),
      setDoc(doc(db, "users/alice/dailyActivity/2026-01-01"), { seconds: 60 }),
      setDoc(doc(db, "users/alice/notifications/n"), {
        title: "Hi",
        body: "",
        href: "/",
        read: false,
      }),
      setDoc(doc(db, "users/alice/userPrograms/live"), { programId: "live" }),
      setDoc(doc(db, "contactMessages/m"), { message: "secret" }),
      setDoc(doc(db, "reminderSchedules/alice"), { nextAt: new Date() }),
      setDoc(doc(db, "platformStats/summary"), { completedSessions: 1 }),
    ]);
  });
});

const entry = (over = {}) => ({
  title: "Today",
  content: "Calm",
  mood: "peaceful",
  tags: [],
  searchTokens: ["today"],
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...over,
});
const guest = () => env.unauthenticatedContext().firestore();
const as = (uid: string, claims = {}) => env.authenticatedContext(uid, claims).firestore();

describe("public content", () => {
  it("lets anyone read published content only", async () => {
    await assertSucceeds(getDoc(doc(guest(), "meditations/live")));
    await assertSucceeds(getDoc(doc(guest(), "categories/c")));
    await assertSucceeds(getDoc(doc(guest(), "programs/live/programDays/001")));
    await assertFails(getDoc(doc(guest(), "meditations/draft")));
    await assertFails(getDoc(doc(as("alice"), "programs/draft")));
    await assertFails(getDoc(doc(as("alice"), "programs/draft/programDays/001")));
  });
  it("only allows list queries limited to published content", async () => {
    await assertFails(getDocs(collection(guest(), "meditations")));
    await assertSucceeds(
      getDocs(query(collection(guest(), "meditations"), where("isPublished", "==", true))),
    );
  });
  it("lets only verified administrators write", async () => {
    await assertFails(setDoc(doc(guest(), "meditations/x"), { isPublished: true }));
    await assertFails(updateDoc(doc(as("alice"), "meditations/live"), { title: "Hacked" }));
    await assertFails(
      setDoc(doc(as("eve", { admin: true, email_verified: false }), "meditations/x"), {
        isPublished: true,
      }),
    );
    await assertFails(
      setDoc(doc(as("eve", { role: "admin", email_verified: true }), "categories/x"), {
        name: "X",
      }),
    );
    await assertSucceeds(setDoc(doc(as("root", admin), "meditations/x"), { isPublished: false }));
    await assertSucceeds(getDoc(doc(as("root", admin), "meditations/draft")));
    await assertSucceeds(deleteDoc(doc(as("root", admin), "categories/c")));
  });
});

describe("profiles", () => {
  const change = (data: object) =>
    updateDoc(doc(as("alice"), "users/alice"), { ...data, updatedAt: serverTimestamp() });
  it("lets people edit permitted fields of their own profile", async () => {
    await assertSucceeds(change({ firstName: "Alice", dailyGoalMinutes: 20 }));
    await assertSucceeds(
      change({
        notificationPreferences: {
          remindersEnabled: true,
          reminderTime: "21:30",
          frequency: "weekends",
        },
      }),
    );
  });
  it("blocks changes to role, uid and email", async () => {
    await assertFails(change({ role: "admin" }));
    await assertFails(change({ uid: "bob" }));
    await assertFails(change({ email: "x@example.com" }));
    await assertFails(change({ isAdmin: true }));
  });
  it("validates values and the server timestamp", async () => {
    await assertFails(change({ dailyGoalMinutes: 0 }));
    await assertFails(change({ firstName: "" }));
    await assertFails(
      change({
        notificationPreferences: {
          remindersEnabled: true,
          reminderTime: "99:99",
          frequency: "daily",
        },
      }),
    );
    await assertFails(
      updateDoc(doc(as("alice"), "users/alice"), { firstName: "A", updatedAt: new Date(0) }),
    );
  });
  it("blocks other people, client creation and deletion", async () => {
    await assertFails(getDoc(doc(as("bob"), "users/alice")));
    await assertFails(getDocs(collection(as("alice"), "users")));
    await assertFails(setDoc(doc(as("bob"), "users/bob"), profile("bob", { role: "admin" })));
    await assertFails(deleteDoc(doc(as("alice"), "users/alice")));
  });
});

describe("private data", () => {
  const paths = [
    "journalEntries/one",
    "userFavorites/live",
    "meditationSessions/s",
    "stats/summary",
    "dailyActivity/2026-01-01",
    "notifications/n",
    "userPrograms/live",
  ];
  it.each(paths)(
    "%s is readable by its owner and nobody else, administrators included",
    async (path) => {
      await assertSucceeds(getDoc(doc(as("alice"), `users/alice/${path}`)));
      await assertFails(getDoc(doc(as("bob"), `users/alice/${path}`)));
      await assertFails(getDoc(doc(guest(), `users/alice/${path}`)));
      await assertFails(getDoc(doc(as("root", admin), `users/alice/${path}`)));
    },
  );
  it("can't be reached with a collection group query", async () => {
    await assertFails(getDocs(collectionGroup(as("root", admin), "journalEntries")));
  });
  it("keeps history, totals and activity server-written", async () => {
    const db = as("alice");
    await assertFails(
      setDoc(doc(db, "users/alice/meditationSessions/fake"), { durationSeconds: 9999 }),
    );
    await assertFails(updateDoc(doc(db, "users/alice/stats/summary"), { currentStreak: 365 }));
    await assertFails(setDoc(doc(db, "users/alice/dailyActivity/2026-01-02"), { seconds: 9999 }));
    await assertFails(setDoc(doc(db, "users/alice/notifications/x"), { title: "x" }));
  });
  it("only allows marking a notification read", async () => {
    await assertSucceeds(
      updateDoc(doc(as("alice"), "users/alice/notifications/n"), { read: true }),
    );
    await assertFails(
      updateDoc(doc(as("alice"), "users/alice/notifications/n"), { title: "Changed" }),
    );
  });
});

describe("journal", () => {
  it("creates, edits and deletes for the owner", async () => {
    const db = as("alice");
    await assertSucceeds(addDoc(collection(db, "users/alice/journalEntries"), entry()));
    await assertSucceeds(
      updateDoc(doc(db, "users/alice/journalEntries/one"), {
        content: "Edited",
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(deleteDoc(doc(db, "users/alice/journalEntries/one")));
  });
  it("blocks writing to someone else's journal and invalid entries", async () => {
    await assertFails(addDoc(collection(as("bob"), "users/alice/journalEntries"), entry()));
    const mine = collection(as("alice"), "users/alice/journalEntries");
    await assertFails(addDoc(mine, entry({ mood: "furious" })));
    await assertFails(addDoc(mine, entry({ content: "x".repeat(10001) })));
    await assertFails(addDoc(mine, entry({ extra: true })));
    await assertFails(
      updateDoc(doc(as("alice"), "users/alice/journalEntries/one"), {
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });
});

describe("favorites and programs", () => {
  it("saves only real meditations, under their own id", async () => {
    const db = as("bob");
    await assertSucceeds(
      setDoc(doc(db, "users/bob/userFavorites/live"), {
        meditationId: "live",
        createdAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db, "users/bob/userFavorites/ghost"), {
        meditationId: "ghost",
        createdAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db, "users/bob/userFavorites/draft"), {
        meditationId: "live",
        createdAt: serverTimestamp(),
      }),
    );
  });
  it("starts published programs and keeps status consistent", async () => {
    const db = as("bob");
    const start = (programId: string) =>
      setDoc(doc(db, `users/bob/userPrograms/${programId}`), {
        programId,
        startedAt: serverTimestamp(),
        completedAt: null,
        currentDay: 1,
        completedDays: [],
        status: "active",
        updatedAt: serverTimestamp(),
      });
    await assertSucceeds(start("live"));
    await assertFails(start("draft"));
    const ref = doc(db, "users/bob/userPrograms/live");
    await assertSucceeds(
      updateDoc(ref, { completedDays: [1], currentDay: 2, updatedAt: serverTimestamp() }),
    );
    await assertFails(updateDoc(ref, { status: "completed", updatedAt: serverTimestamp() }));
    await assertSucceeds(
      updateDoc(ref, {
        status: "completed",
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });
});

describe("server-only collections", () => {
  it.each([
    "contactMessages/m",
    "reminderSchedules/alice",
    "platformStats/summary",
    "rateLimits/x",
  ])("%s is closed to every client", async (path) => {
    for (const db of [guest(), as("alice"), as("root", admin)]) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(setDoc(doc(db, path), { x: 1 }));
    }
  });
});
