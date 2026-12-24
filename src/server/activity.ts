import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { BREATHING_TECHNIQUES } from "@/lib/constants/breathing";
import { dayKey, shiftDay } from "@/lib/utils/dates";
import {
  applySession,
  creditableSeconds,
  EMPTY_STATS,
  isSessionComplete,
} from "@/lib/utils/progress";
import type { SaveSessionInput, StartSessionInput } from "@/lib/validations";
import type { DailyActivity, SessionRecord, UserStats } from "@/types";
import { toIso, toIsoOrNull } from "./convert";

export class ActivityError extends Error {}

/** Title, category and length come from trusted data, never from the client. */
async function describe(input: StartSessionInput) {
  if (input.kind === "breathing") {
    const technique = BREATHING_TECHNIQUES.find((t) => t.id === input.itemId);
    if (!technique || !input.plannedSeconds) throw new ActivityError("Unknown breathing exercise.");
    return {
      title: technique.name,
      slug: "",
      categoryId: "breathing",
      categoryName: "Breathing",
      plannedSeconds: input.plannedSeconds,
    };
  }
  const db = adminDb();
  if (input.kind === "exercise") {
    const doc = await db.doc(`exercises/${input.itemId}`).get();
    if (!doc.exists) throw new ActivityError("Unknown exercise.");
    const steps = doc.get("steps") as { seconds: number }[];
    return {
      title: doc.get("title") as string,
      slug: doc.get("slug") as string,
      categoryId: "exercise",
      categoryName: "Mindfulness exercise",
      plannedSeconds: steps.reduce((sum, s) => sum + s.seconds, 0),
    };
  }
  const doc = await db.doc(`meditations/${input.itemId}`).get();
  if (!doc.exists || doc.get("isPublished") !== true)
    throw new ActivityError("Unknown meditation.");
  const categoryId = doc.get("categoryId") as string;
  const category = await db.doc(`categories/${categoryId}`).get();
  return {
    title: doc.get("title") as string,
    slug: doc.get("slug") as string,
    categoryId,
    categoryName: (category.get("name") as string | undefined) ?? "Meditation",
    plannedSeconds: doc.get("duration") as number,
  };
}

/** Opens a session. The client picks the id, so a retried request is harmless. */
export async function startSession(uid: string, input: StartSessionInput) {
  const details = await describe(input);
  await adminDb()
    .doc(`users/${uid}/meditationSessions/${input.sessionId}`)
    .create({
      kind: input.kind,
      meditationId: input.itemId,
      ...details,
      startedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      completedAt: null,
      durationSeconds: 0,
      lastPosition: 0,
      completionStatus: "in_progress",
    })
    .catch((error: { code?: number }) => {
      if (error.code !== 6) throw error;
    });
}

/**
 * Records progress on a session. Only the difference since the last save is
 * added to the totals, and a completed session is immutable, so retries,
 * duplicate tabs and page-hide beacons can never count anything twice.
 */
export async function saveSession(uid: string, input: SaveSessionInput, now = new Date()) {
  const db = adminDb();
  const user = db.doc(`users/${uid}`);
  const sessionRef = user.collection("meditationSessions").doc(input.sessionId);
  const statsRef = user.collection("stats").doc("summary");

  return db.runTransaction(async (tx) => {
    const [session, statsSnap, profile] = await tx.getAll(sessionRef, statsRef, user);
    if (!session?.exists) throw new ActivityError("Session not found.");
    const previous = session.get("durationSeconds") as number;
    if (session.get("completionStatus") === "completed")
      return { status: "completed" as const, durationSeconds: previous };

    const planned = session.get("plannedSeconds") as number;
    const startedAt = session.get("startedAt") as Timestamp;
    const seconds = Math.max(
      previous,
      creditableSeconds({
        reported: input.listenedSeconds,
        sessionSeconds: planned,
        elapsedMs: now.getTime() - startedAt.toMillis(),
      }),
    );
    const completed = isSessionComplete(seconds, planned);
    const status = completed ? "completed" : input.final ? "partial" : "in_progress";
    const delta = seconds - previous;
    const day = dayKey(now, (profile?.get("timezone") as string | undefined) ?? "UTC");

    if (delta > 0 || completed) {
      const stats = { ...EMPTY_STATS, ...(statsSnap?.data() as Partial<UserStats> | undefined) };
      tx.set(statsRef, {
        ...applySession(stats, {
          day,
          seconds: delta,
          completed,
          categoryId: session.get("categoryId") as string,
        }),
        updatedAt: FieldValue.serverTimestamp(),
      });
      tx.set(
        user.collection("dailyActivity").doc(day),
        {
          date: day,
          seconds: FieldValue.increment(delta),
          sessions: FieldValue.increment(completed ? 1 : 0),
        },
        { merge: true },
      );
    }
    tx.update(sessionRef, {
      durationSeconds: seconds,
      lastPosition: completed ? 0 : Math.min(input.position, planned),
      completionStatus: status,
      completedAt: completed ? Timestamp.fromDate(now) : null,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { status, durationSeconds: seconds };
  });
}

function toSession(doc: FirebaseFirestore.QueryDocumentSnapshot): SessionRecord {
  const d = doc.data();
  return {
    id: doc.id,
    kind: d.kind,
    meditationId: d.meditationId,
    title: d.title,
    slug: d.slug,
    categoryId: d.categoryId,
    categoryName: d.categoryName,
    startedAt: toIso(d.startedAt),
    completedAt: toIsoOrNull(d.completedAt),
    durationSeconds: d.durationSeconds,
    lastPosition: d.lastPosition,
    completionStatus: d.completionStatus,
  };
}

export async function getHistory(
  uid: string,
  options: { limit: number; before?: string; kind?: string },
) {
  let query = adminDb()
    .collection(`users/${uid}/meditationSessions`)
    .orderBy("startedAt", "desc")
    .limit(options.limit + 1);
  if (options.kind) query = query.where("kind", "==", options.kind);
  if (options.before) {
    const cursor = await adminDb().doc(`users/${uid}/meditationSessions/${options.before}`).get();
    if (cursor.exists) query = query.startAfter(cursor);
  }
  const { docs } = await query.get();
  const page = docs.slice(0, options.limit);
  return {
    sessions: page.map(toSession),
    nextCursor: docs.length > options.limit ? (page.at(-1)?.id ?? null) : null,
  };
}

export async function getStats(uid: string): Promise<UserStats> {
  const snap = await adminDb().doc(`users/${uid}/stats/summary`).get();
  return { ...EMPTY_STATS, ...(snap.data() as Partial<UserStats> | undefined) };
}

/** One small document per active day, so six months is at most ~186 reads. */
export async function getActivity(
  uid: string,
  today: string,
  days = 186,
): Promise<DailyActivity[]> {
  const snap = await adminDb()
    .collection(`users/${uid}/dailyActivity`)
    .where("date", ">=", shiftDay(today, -days))
    .orderBy("date")
    .limit(days + 2)
    .get();
  return snap.docs.map((d) => d.data() as DailyActivity);
}
