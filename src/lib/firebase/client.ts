"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { browserLocalPersistence, connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import type { FirebaseStorage } from "firebase/storage";
import type { Functions } from "firebase/functions";
import {
  EMULATOR,
  firebaseConfig,
  functionsRegion,
  isFirebaseConfigured,
  recaptchaSiteKey,
  useEmulators,
} from "./config";

/**
 * Auth is needed on every page. Firestore, Storage and Functions are loaded on
 * demand so they stay out of the bundle for people who are only browsing.
 */
let auth: Auth | undefined;
let appCheckReady: Promise<unknown> | undefined;

function app(): FirebaseApp {
  if (!isFirebaseConfigured) throw new Error("Firebase is not configured. See .env.example.");
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

/** App Check attests that requests come from this app. Must start before other SDK traffic. */
function ensureAppCheck() {
  appCheckReady ??=
    recaptchaSiteKey && !useEmulators
      ? import("firebase/app-check").then(({ initializeAppCheck, ReCaptchaEnterpriseProvider }) =>
          initializeAppCheck(app(), {
            provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
            isTokenAutoRefreshEnabled: true,
          }),
        )
      : Promise.resolve();
  return appCheckReady;
}

export function clientAuth(): Auth {
  if (!auth) {
    void ensureAppCheck();
    auth = getAuth(app());
    if (useEmulators) {
      connectAuthEmulator(auth, `http://${EMULATOR.host}:${EMULATOR.auth}`, {
        disableWarnings: true,
      });
    }
    void auth.setPersistence(browserLocalPersistence);
  }
  return auth;
}

let db: Promise<Firestore> | undefined;
export function clientDb() {
  db ??= (async () => {
    clientAuth();
    await ensureAppCheck();
    const { connectFirestoreEmulator, getFirestore } = await import("firebase/firestore");
    const instance = getFirestore(app());
    if (useEmulators) connectFirestoreEmulator(instance, EMULATOR.host, EMULATOR.firestore);
    return instance;
  })();
  return db;
}

let storage: Promise<FirebaseStorage> | undefined;
export function clientStorage() {
  storage ??= (async () => {
    clientAuth();
    await ensureAppCheck();
    const { connectStorageEmulator, getStorage } = await import("firebase/storage");
    const instance = getStorage(app());
    if (useEmulators) connectStorageEmulator(instance, EMULATOR.host, EMULATOR.storage);
    return instance;
  })();
  return storage;
}

let functions: Promise<Functions> | undefined;
export function clientFunctions() {
  functions ??= (async () => {
    clientAuth();
    await ensureAppCheck();
    const { connectFunctionsEmulator, getFunctions } = await import("firebase/functions");
    const instance = getFunctions(app(), functionsRegion);
    if (useEmulators) connectFunctionsEmulator(instance, EMULATOR.host, EMULATOR.functions);
    return instance;
  })();
  return functions;
}

export async function clientMessaging() {
  const { getMessaging, isSupported } = await import("firebase/messaging");
  return (await isSupported()) ? getMessaging(app()) : null;
}
