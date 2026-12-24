import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { idSchema } from "@/lib/validations";
import { jsonError } from "@/server/http";
import { logError } from "@/server/log";

/** Public captions for a published session, fetched only when someone presses play. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return jsonError("Not found.", 404);
  try {
    const doc = await adminDb().doc(`meditations/${id.data}`).get();
    if (!doc.exists || doc.get("isPublished") !== true) return jsonError("Not found.", 404);
    return NextResponse.json(
      { transcript: doc.get("transcript") ?? [] },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
    );
  } catch (error) {
    logError("transcript.failed", error);
    return jsonError("Captions aren't available right now.", 500);
  }
}
