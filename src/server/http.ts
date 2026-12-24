import "server-only";
import { NextResponse } from "next/server";

/** CSRF guard for cookie-authenticated handlers: browsers always send Origin on POST/DELETE. */
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const jsonError = (error: string, status: number) =>
  NextResponse.json({ error }, { status });
