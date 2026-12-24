import { NextResponse } from "next/server";
import { z } from "zod";
import { saveSessionSchema, startSessionSchema } from "@/lib/validations";
import { ActivityError, saveSession, startSession } from "@/server/activity";
import { getSessionUser } from "@/server/auth";
import { isSameOrigin, jsonError } from "@/server/http";
import { logError } from "@/server/log";
import { rateLimit } from "@/server/rate-limit";

const bodySchema = z.discriminatedUnion("action", [
  startSessionSchema.extend({ action: z.literal("start") }),
  saveSessionSchema.extend({ action: z.literal("save") }),
]);

/** A route handler rather than a Server Action so `keepalive` can save progress as a page closes. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Forbidden.", 403);
  const user = await getSessionUser();
  if (!user) return jsonError("Sign in to track your practice.", 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid request.", 400);
  try {
    if (parsed.data.action === "start") {
      // Far above real use. Saves need an existing session, so limiting starts limits both.
      if (!(await rateLimit("activity", user.uid, 120, 3600)))
        return jsonError("Too many sessions started. Try again later.", 429);
      await startSession(user.uid, parsed.data);
      return NextResponse.json({ status: "in_progress" });
    }
    return NextResponse.json(await saveSession(user.uid, parsed.data));
  } catch (error) {
    if (error instanceof ActivityError) return jsonError(error.message, 404);
    logError("activity.failed", error, { action: parsed.data.action });
    return jsonError("We couldn't save your progress.", 500);
  }
}
