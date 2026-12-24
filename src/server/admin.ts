import "server-only";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  Category,
  ContactMessage,
  Instructor,
  Meditation,
  Program,
  ProgramDay,
} from "@/types";
import { toIso } from "./convert";

/** Admin reads. Every caller is a page that has already awaited requireAdmin(). */

function map<T>(doc: FirebaseFirestore.DocumentSnapshot): T {
  const { createdAt, updatedAt, ...rest } = doc.data() ?? {};
  return { ...rest, id: doc.id, createdAt: toIso(createdAt), updatedAt: toIso(updatedAt) } as T;
}

export interface AdminOverview {
  users: number;
  meditations: number;
  programs: number;
  completedSessions: number;
  newMessages: number;
  popularCategories: { name: string; completed: number }[];
  mostPlayed: { id: string; title: string; slug: string; playCount: number }[];
  recentDays: { date: string; signups: number; plays: number; completed: number }[];
}

/** Counts use aggregation queries and maintained counters: no collection is read in full. */
export async function getOverview(): Promise<AdminOverview> {
  const db = adminDb();
  const count = async (q: FirebaseFirestore.Query) => (await q.count().get()).data().count;
  const [users, meditations, programs, newMessages, summary, categories, played, days] =
    await Promise.all([
      count(db.collection("users")),
      count(db.collection("meditations")),
      count(db.collection("programs")),
      count(db.collection("contactMessages").where("status", "==", "new")),
      db.doc("platformStats/summary").get(),
      db.collection("categories").select("name").limit(100).get(),
      db
        .collection("meditations")
        .orderBy("playCount", "desc")
        .select("title", "slug", "playCount")
        .limit(5)
        .get(),
      db.collection("platformDaily").orderBy("date", "desc").limit(14).get(),
    ]);
  const names = new Map(categories.docs.map((d) => [d.id, String(d.get("name"))]));
  const byCategory = (summary.get("categoryCompletions") ?? {}) as Record<string, number>;
  return {
    users,
    meditations,
    programs,
    newMessages,
    completedSessions: (summary.get("completedSessions") as number | undefined) ?? 0,
    popularCategories: Object.entries(byCategory)
      .map(([id, completed]) => ({
        name:
          names.get(id) ??
          ({ breathing: "Breathing", exercise: "Exercises" }[id] || "Removed category"),
        completed,
      }))
      .sort((a, b) => b.completed - a.completed)
      .slice(0, 6),
    mostPlayed: played.docs.map((d) => ({
      id: d.id,
      title: d.get("title"),
      slug: d.get("slug"),
      playCount: d.get("playCount") ?? 0,
    })),
    recentDays: days.docs
      .map((d) => ({
        date: d.get("date"),
        signups: d.get("signups") ?? 0,
        plays: d.get("plays") ?? 0,
        completed: d.get("completed") ?? 0,
      }))
      .reverse(),
  };
}

export const ADMIN_PAGE_SIZE = 20;

export async function listMeditations(after?: string) {
  const db = adminDb();
  let q = db
    .collection("meditations")
    .orderBy("createdAt", "desc")
    .limit(ADMIN_PAGE_SIZE + 1);
  if (after) {
    const cursor = await db.doc(`meditations/${after}`).get();
    if (cursor.exists) q = q.startAfter(cursor);
  }
  const { docs } = await q.get();
  const page = docs.slice(0, ADMIN_PAGE_SIZE);
  return {
    items: page.map((d) => map<Meditation>(d)),
    nextCursor: docs.length > ADMIN_PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
  };
}

export async function getMeditation(id: string) {
  const doc = await adminDb().doc(`meditations/${id}`).get();
  return doc.exists ? map<Meditation>(doc) : null;
}

export async function listAdminPrograms() {
  const snap = await adminDb().collection("programs").orderBy("createdAt", "desc").limit(100).get();
  return snap.docs.map((d) => map<Program>(d));
}

export async function getAdminProgram(id: string) {
  const doc = await adminDb().doc(`programs/${id}`).get();
  if (!doc.exists) return null;
  const days = await doc.ref.collection("programDays").orderBy("dayNumber").limit(60).get();
  return { program: map<Program>(doc), days: days.docs.map((d) => d.data() as ProgramDay) };
}

/** Uncached lookups for form selects, so new categories and drafts appear at once. */
export async function getFormOptions() {
  const db = adminDb();
  const [categories, instructors, meditations, exercises] = await Promise.all([
    db.collection("categories").orderBy("displayOrder").limit(100).get(),
    db.collection("instructors").orderBy("name").limit(100).get(),
    db.collection("meditations").orderBy("title").select("title").limit(500).get(),
    db.collection("exercises").orderBy("displayOrder").select("title").limit(100).get(),
  ]);
  const option = (d: FirebaseFirestore.QueryDocumentSnapshot) => ({
    id: d.id,
    title: String(d.get("title")),
  });
  return {
    categories: categories.docs.map((d) => map<Category>(d)),
    instructors: instructors.docs.map((d) => map<Instructor>(d)),
    meditations: meditations.docs.map(option),
    exercises: exercises.docs.map(option),
  };
}

export async function listUsers(pageToken?: string) {
  const result = await adminAuth().listUsers(25, pageToken || undefined);
  return {
    users: result.users.map((u) => ({
      uid: u.uid,
      name: u.displayName ?? "",
      email: u.email ?? "",
      emailVerified: u.emailVerified,
      disabled: u.disabled,
      isAdmin: u.customClaims?.admin === true,
      createdAt: new Date(u.metadata.creationTime).toISOString(),
    })),
    nextPageToken: result.pageToken ?? null,
  };
}

export async function listMessages(after?: string) {
  const db = adminDb();
  let q = db
    .collection("contactMessages")
    .orderBy("createdAt", "desc")
    .limit(ADMIN_PAGE_SIZE + 1);
  if (after) {
    const cursor = await db.doc(`contactMessages/${after}`).get();
    if (cursor.exists) q = q.startAfter(cursor);
  }
  const { docs } = await q.get();
  const page = docs.slice(0, ADMIN_PAGE_SIZE);
  return {
    items: page.map((d) => map<ContactMessage>(d)),
    nextCursor: docs.length > ADMIN_PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
  };
}
