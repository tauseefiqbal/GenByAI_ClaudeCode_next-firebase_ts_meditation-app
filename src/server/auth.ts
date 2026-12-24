import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { DecodedIdToken } from "firebase-admin/auth";
import { FieldValue } from "firebase-admin/firestore";
import { SESSION_COOKIE } from "@/lib/constants";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type { UserProfile } from "@/types";
import { toIso } from "./convert";

export interface SessionUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

const toUser = (token: DecodedIdToken): SessionUser => ({
  uid: token.uid,
  email: token.email ?? "",
  emailVerified: token.email_verified === true,
  isAdmin: token.admin === true && token.email_verified === true,
});

/**
 * The signed-in user, from the httpOnly session cookie. `checkRevoked` means
 * logout, password changes and disabled accounts take effect immediately.
 * Deduplicated per request, never cached between requests.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  try {
    return toUser(await adminAuth().verifySessionCookie(cookie, true));
  } catch {
    return null;
  }
});

export async function requireUser(nextPath: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin/dashboard");
  if (!user.isAdmin) redirect("/dashboard?denied=admin");
  return user;
}

export const defaultProfile = {
  photoURL: "",
  role: "user" as const,
  experienceLevel: "beginner" as const,
  preferredMeditationDuration: 10,
  interests: [] as string[],
  dailyGoalMinutes: 10,
  notificationPreferences: {
    remindersEnabled: false,
    reminderTime: "08:00",
    frequency: "daily" as const,
  },
};

/** Creates users/{uid} on first sign-in. Safe to call on every sign-in. */
export async function ensureProfile(
  token: DecodedIdToken,
  details: { firstName?: string; lastName?: string; timezone: string },
) {
  const ref = adminDb().doc(`users/${token.uid}`);
  const existing = await ref.get();
  if (existing.exists) {
    if (existing.get("email") !== token.email)
      await ref.update({ email: token.email ?? "", updatedAt: FieldValue.serverTimestamp() });
    return;
  }
  const [first = "", ...rest] = String(token.name ?? "")
    .trim()
    .split(/\s+/);
  await ref
    .create({
      ...defaultProfile,
      uid: token.uid,
      firstName: (details.firstName || first || "Friend").slice(0, 50),
      lastName: (details.lastName || rest.join(" ")).slice(0, 50),
      email: token.email ?? "",
      photoURL: typeof token.picture === "string" ? token.picture : "",
      timezone: details.timezone,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    .catch((error: { code?: number }) => {
      if (error.code !== 6) throw error; // ALREADY_EXISTS: a parallel sign-in won.
    });
}

export const getProfile = cache(async (uid: string): Promise<UserProfile> => {
  const snap = await adminDb().doc(`users/${uid}`).get();
  const d = snap.data() ?? {};
  return {
    ...defaultProfile,
    firstName: "Friend",
    lastName: "",
    email: "",
    timezone: "UTC",
    ...d,
    uid,
    createdAt: toIso(d.createdAt),
    updatedAt: undefined,
  } as UserProfile;
});
