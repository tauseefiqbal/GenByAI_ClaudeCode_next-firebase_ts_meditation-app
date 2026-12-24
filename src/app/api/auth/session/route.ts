import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/constants";
import { adminAuth, FirebaseNotConfiguredError } from "@/lib/firebase/admin";
import { createSessionSchema } from "@/lib/validations";
import { ensureProfile } from "@/server/auth";
import { isSameOrigin, jsonError } from "@/server/http";
import { logError } from "@/server/log";

/** Exchanges a fresh Firebase ID token for an httpOnly session cookie. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Forbidden.", 403);
  const parsed = createSessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid request.", 400);

  try {
    const token = await adminAuth().verifyIdToken(parsed.data.idToken, true);
    // A stolen older token can't be traded for a long-lived cookie.
    if (Date.now() / 1000 - token.auth_time > 5 * 60)
      return jsonError("Please sign in again.", 401);
    await ensureProfile(token, parsed.data);
    const value = await adminAuth().createSessionCookie(parsed.data.idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });
    (await cookies()).set(SESSION_COOKIE, value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" && new URL(request.url).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof FirebaseNotConfiguredError)
      return jsonError("Sign-in isn't set up on this server yet.", 503);
    const code = (error as { code?: string }).code ?? "";
    if (code.startsWith("auth/")) return jsonError("Please sign in again.", 401);
    logError("session.create_failed", error);
    return jsonError("We couldn't sign you in. Try again in a moment.", 500);
  }
}

/** Clears the cookie and revokes the account's refresh tokens, so copies of it stop working. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Forbidden.", 403);
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  store.delete(SESSION_COOKIE);
  if (value) {
    try {
      const { sub } = await adminAuth().verifySessionCookie(value);
      await adminAuth().revokeRefreshTokens(sub);
    } catch (error) {
      // An expired cookie has nothing left to revoke.
      if (!(error as { code?: string }).code?.startsWith("auth/"))
        logError("session.revoke_failed", error);
    }
  }
  return NextResponse.json({ ok: true });
}
