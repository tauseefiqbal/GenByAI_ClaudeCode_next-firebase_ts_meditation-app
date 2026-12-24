import { cert, getApps, initializeApp } from "firebase-admin/app";

/**
 * Admin SDK for command-line scripts. "demo-" projects use the emulators and
 * nothing else; any other project needs real credentials.
 */
export function initAdmin() {
  const projectId =
    process.env.GCLOUD_PROJECT ||
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "demo-stillgrove";
  const isDemo = projectId.startsWith("demo-");
  const bucket = isDemo
    ? `${projectId}.appspot.com`
    : process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucket) throw new Error("Set NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET.");

  if (isDemo) {
    process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8085";
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9095";
    process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= "127.0.0.1:9195";
    if (!getApps().length) initializeApp({ projectId, storageBucket: bucket });
  } else {
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
    if (!clientEmail || !privateKey)
      throw new Error(
        "Set FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY in .env.local.",
      );
    if (!getApps().length)
      initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
        storageBucket: bucket,
      });
  }
  const base = isDemo ? "http://127.0.0.1:9195" : "https://firebasestorage.googleapis.com";
  return {
    projectId,
    isDemo,
    mediaUrl: (path: string) => `${base}/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`,
  };
}
