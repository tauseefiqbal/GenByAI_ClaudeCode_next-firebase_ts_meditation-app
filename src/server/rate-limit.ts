import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";

/**
 * Fixed-window limiter in Firestore, so it holds across serverless instances.
 * Keys are hashed: no raw IP address is ever stored. Documents carry a TTL.
 */
export async function rateLimit(
  scope: string,
  subject: string,
  limit: number,
  windowSeconds: number,
) {
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const key = createHash("sha256").update(`${scope}:${subject}:${window}`).digest("hex");
  const ref = adminDb().doc(`rateLimits/${key}`);
  return adminDb().runTransaction(async (tx) => {
    const count = ((await tx.get(ref)).get("count") as number | undefined) ?? 0;
    if (count >= limit) return false;
    tx.set(ref, {
      count: count + 1,
      expiresAt: Timestamp.fromMillis((window + 2) * windowSeconds * 1000),
    });
    return true;
  });
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
