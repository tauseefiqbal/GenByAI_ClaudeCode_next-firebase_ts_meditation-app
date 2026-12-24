"use client";

import { clientDb } from "@/lib/firebase/client";
import { toggleDay } from "@/lib/utils/programs";
import type { UserProgram } from "@/types";

const load = () => Promise.all([clientDb(), import("firebase/firestore")]);

type Progress = Pick<UserProgram, "completedDays" | "currentDay" | "status">;

export async function fetchProgress(uid: string, programId: string): Promise<Progress | null> {
  const [db, { doc, getDoc }] = await load();
  const snap = await getDoc(doc(db, `users/${uid}/userPrograms/${programId}`));
  return snap.exists() ? (snap.data() as Progress) : null;
}

export async function startProgram(uid: string, programId: string): Promise<Progress> {
  const [db, { doc, serverTimestamp, setDoc }] = await load();
  const progress: Progress = { completedDays: [], currentDay: 1, status: "active" };
  await setDoc(doc(db, `users/${uid}/userPrograms/${programId}`), {
    programId,
    ...progress,
    startedAt: serverTimestamp(),
    completedAt: null,
    updatedAt: serverTimestamp(),
  });
  return progress;
}

/** A transaction, so marking days on two devices at once can't lose either change. */
export async function toggleProgramDay(
  uid: string,
  programId: string,
  day: number,
  durationDays: number,
) {
  const [db, { doc, runTransaction, serverTimestamp }] = await load();
  const ref = doc(db, `users/${uid}/userPrograms/${programId}`);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Start the program first.");
    const next = toggleDay(snap.data() as Progress, day, durationDays);
    tx.update(ref, {
      ...next,
      completedAt: next.status === "completed" ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
    return next;
  });
}

export async function leaveProgram(uid: string, programId: string) {
  const [db, { deleteDoc, doc }] = await load();
  await deleteDoc(doc(db, `users/${uid}/userPrograms/${programId}`));
}
