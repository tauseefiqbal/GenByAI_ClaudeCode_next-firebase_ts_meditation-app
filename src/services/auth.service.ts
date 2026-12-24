"use client";

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { clientAuth } from "@/lib/firebase/client";
import type { LoginInput, RegisterInput } from "@/lib/validations";

/** Sign-in happens in the browser; the server then swaps the ID token for a session cookie. */
async function openSession(user: User, names?: { firstName: string; lastName: string }) {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      idToken: await user.getIdToken(true),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...names,
    }),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    await signOut(clientAuth());
    throw new Error(body.error ?? "We couldn't sign you in. Try again in a moment.");
  }
}

export async function register(input: RegisterInput) {
  const { user } = await createUserWithEmailAndPassword(clientAuth(), input.email, input.password);
  await updateProfile(user, { displayName: `${input.firstName} ${input.lastName}`.trim() });
  await openSession(user, input);
  // A failed email shouldn't undo a successful registration; it can be resent from the dashboard.
  await sendVerification(user).catch(() => undefined);
}

export async function login(input: LoginInput) {
  const { user } = await signInWithEmailAndPassword(clientAuth(), input.email, input.password);
  await openSession(user);
}

export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const { user } = await signInWithPopup(clientAuth(), provider);
  await openSession(user);
}

export async function logout() {
  await fetch("/api/auth/session", { method: "DELETE" });
  await signOut(clientAuth());
}

/** Resolves even when no account exists, so this can't be used to discover who has one. */
export async function requestPasswordReset(email: string) {
  try {
    await sendPasswordResetEmail(clientAuth(), email, { url: `${window.location.origin}/login` });
  } catch (error) {
    if ((error as { code?: string }).code !== "auth/user-not-found") throw error;
  }
}

export function sendVerification(user = clientAuth().currentUser) {
  if (!user) throw new Error("Sign in first.");
  return sendEmailVerification(user, { url: `${window.location.origin}/dashboard` });
}

const MESSAGES: Record<string, string> = {
  "auth/email-already-in-use": "An account already uses that email. Sign in instead.",
  "auth/invalid-credential": "That email and password don't match.",
  "auth/user-not-found": "That email and password don't match.",
  "auth/wrong-password": "That email and password don't match.",
  "auth/user-disabled": "This account has been disabled. Contact us if you think that's a mistake.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "You seem to be offline. Check your connection and try again.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
  "auth/weak-password": "Choose a stronger password.",
  "auth/account-exists-with-different-credential":
    "That email already has an account with a password. Sign in that way.",
};

/** A message for the person, or null when they simply closed the Google window. */
export function authErrorMessage(error: unknown): string | null {
  const code = (error as { code?: string }).code ?? "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null;
  if (MESSAGES[code]) return MESSAGES[code];
  if (!code && error instanceof Error) return error.message;
  return "Something went wrong. Try again in a moment.";
}
