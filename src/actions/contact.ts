"use server";

import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { contactSchema } from "@/lib/validations";
import { logError } from "@/server/log";
import { clientIp, rateLimit } from "@/server/rate-limit";
import type { ActionResult } from "@/types";

export async function sendContactMessage(input: unknown): Promise<ActionResult> {
  const honeypot = z.object({ website: z.string().min(1) }).safeParse(input);
  if (honeypot.success) return { ok: true, data: undefined }; // Tell bots nothing.

  const parsed = contactSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  try {
    if (!(await rateLimit("contact", await clientIp(), 5, 3600)))
      return { ok: false, error: "You've sent several messages already. Try again in an hour." };
    const { name, email, subject, message } = parsed.data;
    await adminDb().collection("contactMessages").add({
      name,
      email,
      subject,
      message,
      status: "new",
      createdAt: FieldValue.serverTimestamp(),
    });
    return { ok: true, data: undefined };
  } catch (error) {
    logError("contact.failed", error);
    return { ok: false, error: "Your message wasn't sent. Try again in a moment." };
  }
}
