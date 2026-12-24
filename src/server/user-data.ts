import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import type { AppNotification, UserProgram } from "@/types";
import { toIso, toIsoOrNull } from "./convert";

export async function getFavoriteIds(uid: string, limit = 200): Promise<string[]> {
  const snap = await adminDb()
    .collection(`users/${uid}/userFavorites`)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return snap.docs.map((d) => d.id);
}

export async function getUserPrograms(uid: string): Promise<UserProgram[]> {
  const snap = await adminDb()
    .collection(`users/${uid}/userPrograms`)
    .orderBy("updatedAt", "desc")
    .limit(50)
    .get();
  return snap.docs.map((d) => ({
    programId: d.id,
    startedAt: toIso(d.get("startedAt")),
    completedAt: toIsoOrNull(d.get("completedAt")),
    currentDay: d.get("currentDay"),
    completedDays: d.get("completedDays"),
    status: d.get("status"),
  }));
}

export async function getNotifications(uid: string, limit = 5): Promise<AppNotification[]> {
  const snap = await adminDb()
    .collection(`users/${uid}/notifications`)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return snap.docs.map((d) => ({
    id: d.id,
    title: d.get("title"),
    body: d.get("body"),
    href: d.get("href"),
    read: d.get("read"),
    createdAt: toIso(d.get("createdAt")),
  }));
}
