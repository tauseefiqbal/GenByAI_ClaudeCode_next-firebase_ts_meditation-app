"use client";

import { updateProfile } from "firebase/auth";
import { clientAuth, clientDb, clientMessaging, clientStorage } from "@/lib/firebase/client";
import { vapidKey } from "@/lib/firebase/config";
import type { ProfileInput } from "@/lib/validations";
import type { NotificationPreferences } from "@/types";

const load = () => Promise.all([clientDb(), import("firebase/firestore")]);

async function update(uid: string, data: Record<string, unknown>) {
  const [db, { doc, serverTimestamp, updateDoc }] = await load();
  await updateDoc(doc(db, `users/${uid}`), { ...data, updatedAt: serverTimestamp() });
}

export async function saveProfile(uid: string, input: ProfileInput) {
  await update(uid, input);
  const { currentUser } = clientAuth();
  if (currentUser) {
    await updateProfile(currentUser, {
      displayName: `${input.firstName} ${input.lastName}`.trim(),
    });
    await currentUser.getIdToken(true); // Updates the name shown in the header.
  }
}

export const saveReminders = (uid: string, notificationPreferences: NotificationPreferences) =>
  update(uid, { notificationPreferences });

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const AVATAR_MAX_BYTES = 3 * 1024 * 1024;

/** One file per person, replaced in place. The URL's token is known only to its owner. */
export async function uploadAvatar(uid: string, file: File) {
  if (!AVATAR_TYPES.includes(file.type)) throw new Error("Choose a JPG, PNG, WebP or AVIF image.");
  if (file.size >= AVATAR_MAX_BYTES) throw new Error("Choose an image smaller than 3 MB.");
  const [storage, { getDownloadURL, ref, uploadBytes }] = await Promise.all([
    clientStorage(),
    import("firebase/storage"),
  ]);
  const target = ref(storage, `users/${uid}/avatar/picture`);
  await uploadBytes(target, file, {
    contentType: file.type,
    cacheControl: "private, max-age=3600",
  });
  const photoURL = await getDownloadURL(target);
  await update(uid, { photoURL });
  return photoURL;
}

export async function removeAvatar(uid: string) {
  const [storage, { deleteObject, ref }] = await Promise.all([
    clientStorage(),
    import("firebase/storage"),
  ]);
  await update(uid, { photoURL: "" });
  await deleteObject(ref(storage, `users/${uid}/avatar/picture`)).catch(
    (error: { code?: string }) => {
      if (error.code !== "storage/object-not-found") throw error; // Google photos aren't stored here.
    },
  );
}

export async function markNotificationRead(uid: string, id: string) {
  const [db, { doc, updateDoc }] = await load();
  await updateDoc(doc(db, `users/${uid}/notifications/${id}`), { read: true });
}

export type PushResult = "enabled" | "denied" | "unavailable";

/** Asks for browser permission. Only ever called from the button in settings. */
export async function enablePush(uid: string): Promise<PushResult> {
  if (!vapidKey || !("Notification" in window)) return "unavailable";
  const messaging = await clientMessaging();
  if (!messaging) return "unavailable";
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const { getToken } = await import("firebase/messaging");
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const id = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const [db, { doc, serverTimestamp, setDoc }] = await load();
  await setDoc(doc(db, `users/${uid}/fcmTokens/${id}`), { token, createdAt: serverTimestamp() });
  return "enabled";
}
