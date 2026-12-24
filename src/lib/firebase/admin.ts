import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { EMULATOR, firebaseConfig, useEmulators } from "./config";

const APP_NAME = "stillgrove-server";

export class FirebaseNotConfiguredError extends Error {
  constructor() {
    super("The Firebase Admin SDK is not configured. Set the FIREBASE_ADMIN_* variables.");
    this.name = "FirebaseNotConfiguredError";
  }
}

function adminApp(): App {
  const existing = getApps().find((a) => a.name === APP_NAME);
  if (existing) return existing;

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || firebaseConfig.projectId;
  if (useEmulators) {
    process.env.FIRESTORE_EMULATOR_HOST = `${EMULATOR.host}:${EMULATOR.firestore}`;
    process.env.FIREBASE_AUTH_EMULATOR_HOST = `${EMULATOR.host}:${EMULATOR.auth}`;
    return initializeApp({ projectId }, APP_NAME);
  }

  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) throw new FirebaseNotConfiguredError();
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }, APP_NAME);
}

export const adminAuth = () => getAuth(adminApp());
export const adminDb = () => getFirestore(adminApp());
