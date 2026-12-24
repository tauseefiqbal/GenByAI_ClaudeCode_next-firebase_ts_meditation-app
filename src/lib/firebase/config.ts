/** Browser-safe Firebase configuration. NEXT_PUBLIC_ values must be read literally. */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

/**
 * Emulators accept unsigned tokens, so they are only ever used with "demo-"
 * projects, which cannot reach real Firebase resources.
 */
export const useEmulators =
  process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true" &&
  firebaseConfig.projectId.startsWith("demo-");

export const EMULATOR = {
  host: "127.0.0.1",
  auth: 9095,
  firestore: 8085,
  storage: 9195,
  functions: 5011,
};

export const functionsRegion = process.env.NEXT_PUBLIC_FIREBASE_FUNCTIONS_REGION || "us-central1";
export const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "";
export const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";

/**
 * A media URL without a download token, so Storage Security Rules decide who
 * can read the file (tokens bypass rules).
 */
export function mediaUrl(path: string) {
  const base = useEmulators
    ? `http://${EMULATOR.host}:${EMULATOR.storage}`
    : "https://firebasestorage.googleapis.com";
  return `${base}/v0/b/${firebaseConfig.storageBucket}/o/${encodeURIComponent(path)}?alt=media`;
}
