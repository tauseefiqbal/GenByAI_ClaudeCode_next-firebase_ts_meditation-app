"use client";

import type { DocumentSnapshot, QueryConstraint } from "firebase/firestore";
import { clientDb } from "@/lib/firebase/client";
import { searchTokens } from "@/lib/utils/journal";
import type { JournalInput } from "@/lib/validations";
import type { JournalEntry } from "@/types";

/**
 * Journal entries go straight between the browser and Firestore, guarded by
 * Security Rules. They never pass through this app's own server or its APIs.
 */
const load = () => Promise.all([clientDb(), import("firebase/firestore")]);
const PAGE_SIZE = 10;

export interface JournalFilter {
  search: string;
  /** Local calendar days, "yyyy-MM-dd". */
  from: string;
  to: string;
}
export interface JournalPage {
  entries: JournalEntry[];
  cursor: DocumentSnapshot | null;
}

function toEntry(doc: DocumentSnapshot): JournalEntry {
  const d = doc.data({ serverTimestamps: "estimate" })!;
  return {
    id: doc.id,
    title: d.title,
    content: d.content,
    mood: d.mood,
    tags: d.tags,
    createdAt: d.createdAt.toDate().toISOString(),
    updatedAt: d.updatedAt.toDate().toISOString(),
  };
}

export async function listEntries(
  uid: string,
  filter: JournalFilter,
  after: DocumentSnapshot | null = null,
): Promise<JournalPage> {
  const [db, f] = await load();
  const terms = searchTokens(filter.search);
  const constraints: QueryConstraint[] = [];
  // Firestore matches one word per query; any others are checked on each result.
  const main = [...terms].sort((a, b) => b.length - a.length)[0];
  if (main) constraints.push(f.where("searchTokens", "array-contains", main));
  if (filter.from)
    constraints.push(f.where("createdAt", ">=", new Date(`${filter.from}T00:00:00`)));
  if (filter.to)
    constraints.push(f.where("createdAt", "<=", new Date(`${filter.to}T23:59:59.999`)));
  constraints.push(f.orderBy("createdAt", "desc"));
  if (after) constraints.push(f.startAfter(after));
  constraints.push(f.limit(PAGE_SIZE + 1));

  const { docs } = await f.getDocs(
    f.query(f.collection(db, `users/${uid}/journalEntries`), ...constraints),
  );
  const page = docs.slice(0, PAGE_SIZE);
  return {
    entries: page
      .filter((d) => terms.every((t) => (d.get("searchTokens") as string[]).includes(t)))
      .map(toEntry),
    cursor: docs.length > PAGE_SIZE ? (page.at(-1) ?? null) : null,
  };
}

const fields = (input: JournalInput) => ({
  ...input,
  searchTokens: searchTokens(input.title, input.tags.join(" "), input.content),
});

export async function createEntry(uid: string, input: JournalInput) {
  const [db, { addDoc, collection, serverTimestamp }] = await load();
  await addDoc(collection(db, `users/${uid}/journalEntries`), {
    ...fields(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateEntry(uid: string, id: string, input: JournalInput) {
  const [db, { doc, serverTimestamp, updateDoc }] = await load();
  await updateDoc(doc(db, `users/${uid}/journalEntries/${id}`), {
    ...fields(input),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteEntry(uid: string, id: string) {
  const [db, { deleteDoc, doc }] = await load();
  await deleteDoc(doc(db, `users/${uid}/journalEntries/${id}`));
}
