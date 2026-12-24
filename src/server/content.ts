import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import type { DocumentData, DocumentSnapshot } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import type {
  Category,
  Exercise,
  Instructor,
  Meditation,
  MeditationSummary,
  Program,
  ProgramDay,
} from "@/types";
import { toIso } from "./convert";

/**
 * Published content, shared by every visitor and cached across requests. Admin
 * edits expire the CONTENT_TAG, so changes show up straight away; the five
 * minute window covers changes made outside the app (such as play counts).
 *
 * `connection()` keeps these pages out of the build-time prerender, so
 * `next build` needs no Firebase credentials.
 */
export const CONTENT_TAG = "content";
const REVALIDATE_SECONDS = 300;
/** Upper bound for one catalogue read. Search and filters run on this cached list. */
const CATALOG_LIMIT = 500;

function cached<A extends unknown[], R>(key: string, load: (...args: A) => Promise<R>) {
  const shared = unstable_cache(load, [key], {
    tags: [CONTENT_TAG],
    revalidate: REVALIDATE_SECONDS,
  });
  return cache(async (...args: A): Promise<R> => {
    await connection();
    return shared(...args);
  });
}

function mapDoc<T>(doc: DocumentSnapshot): T {
  const data = doc.data() as DocumentData;
  const { createdAt, updatedAt, ...rest } = data;
  return { ...rest, id: doc.id, createdAt: toIso(createdAt), updatedAt: toIso(updatedAt) } as T;
}

export const getCategories = cached("categories", async () => {
  const snap = await adminDb().collection("categories").orderBy("displayOrder").limit(100).get();
  return snap.docs.map((d) => mapDoc<Category>(d));
});

export const getInstructors = cached("instructors", async () => {
  const snap = await adminDb().collection("instructors").orderBy("name").limit(100).get();
  return snap.docs.map((d) => mapDoc<Instructor>(d));
});

const SUMMARY_FIELDS = [
  "title",
  "slug",
  "shortDescription",
  "thumbnailURL",
  "audioURL",
  "audioMode",
  "kind",
  "duration",
  "categoryId",
  "instructorId",
  "difficulty",
  "recommendedFor",
  "tags",
  "isFeatured",
  "isPublished",
  "playCount",
  "createdAt",
  "updatedAt",
];

export const getCatalog = cached("catalog", async (): Promise<MeditationSummary[]> => {
  const db = adminDb();
  const [meditations, categories, instructors] = await Promise.all([
    db
      .collection("meditations")
      .where("isPublished", "==", true)
      .select(...SUMMARY_FIELDS)
      .limit(CATALOG_LIMIT)
      .get(),
    db.collection("categories").select("name").limit(100).get(),
    db.collection("instructors").select("name").limit(100).get(),
  ]);
  const nameOf = (docs: typeof categories) =>
    new Map(docs.docs.map((d) => [d.id, String(d.get("name"))]));
  const categoryNames = nameOf(categories);
  const instructorNames = nameOf(instructors);
  return meditations.docs.map((doc) => {
    const m = mapDoc<MeditationSummary>(doc);
    return {
      ...m,
      categoryName: categoryNames.get(m.categoryId) ?? "Meditation",
      instructorName: instructorNames.get(m.instructorId) ?? "Stillgrove",
    };
  });
});

export const getMeditationBySlug = cached("meditation", async (slug: string) => {
  const snap = await adminDb()
    .collection("meditations")
    .where("slug", "==", slug)
    .where("isPublished", "==", true)
    .limit(1)
    .get();
  return snap.empty ? null : mapDoc<Meditation>(snap.docs[0]!);
});

export const getPrograms = cached("programs", async () => {
  const snap = await adminDb()
    .collection("programs")
    .where("isPublished", "==", true)
    .orderBy("createdAt", "desc")
    .limit(60)
    .get();
  return snap.docs.map((d) => mapDoc<Program>(d));
});

export const getProgramBySlug = cached("program", async (slug: string) => {
  const snap = await adminDb()
    .collection("programs")
    .where("slug", "==", slug)
    .where("isPublished", "==", true)
    .limit(1)
    .get();
  const doc = snap.docs[0];
  if (!doc) return null;
  const days = await doc.ref.collection("programDays").orderBy("dayNumber").limit(60).get();
  return { program: mapDoc<Program>(doc), days: days.docs.map((d) => d.data() as ProgramDay) };
});

export const getExercises = cached("exercises", async () => {
  const snap = await adminDb().collection("exercises").orderBy("displayOrder").limit(100).get();
  return snap.docs.map((d) => mapDoc<Exercise>(d));
});
