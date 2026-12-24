"use client";

import { clientDb } from "@/lib/firebase/client";

/** users/{uid}/userFavorites/{meditationId}: the id is the key, so adding twice is harmless. */
export async function fetchFavoriteIds(uid: string) {
  const [db, { collection, getDocs, limit, orderBy, query }] = await Promise.all([
    clientDb(),
    import("firebase/firestore"),
  ]);
  const snap = await getDocs(
    query(collection(db, `users/${uid}/userFavorites`), orderBy("createdAt", "desc"), limit(200)),
  );
  return snap.docs.map((d) => d.id);
}

export async function setFavorite(uid: string, meditationId: string, favorite: boolean) {
  const [db, { deleteDoc, doc, serverTimestamp, setDoc }] = await Promise.all([
    clientDb(),
    import("firebase/firestore"),
  ]);
  const ref = doc(db, `users/${uid}/userFavorites/${meditationId}`);
  if (favorite) await setDoc(ref, { meditationId, createdAt: serverTimestamp() });
  else await deleteDoc(ref);
}
