"use server";

import { revalidatePath, updateTag } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import {
  categorySchema,
  idSchema,
  programSchema,
  publishableMeditationSchema,
} from "@/lib/validations";
import { getSessionUser } from "@/server/auth";
import { CONTENT_TAG } from "@/server/content";
import { logError } from "@/server/log";
import type { ActionResult } from "@/types";

/** A problem the administrator can fix, safe to show as is. */
class AdminError extends Error {}

/** Every action re-checks the verified admin claim, validates input and refreshes public pages. */
async function run<S extends z.ZodType, T>(
  event: string,
  schema: S,
  input: unknown,
  work: (data: z.infer<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  const user = await getSessionUser();
  if (!user?.isAdmin) return { ok: false, error: "You need administrator access to do that." };
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[] | undefined>,
    };
  try {
    const data = await work(parsed.data);
    updateTag(CONTENT_TAG);
    revalidatePath("/admin", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, error: error.message };
    logError(event, error, { admin: user.uid });
    return { ok: false, error: "That didn't save. Try again in a moment." };
  }
}

const withId = <S extends z.ZodType>(value: S) =>
  z.object({ id: idSchema, isNew: z.boolean(), value });

async function assertSlugFree(collection: string, slug: string, id: string) {
  const taken = await adminDb().collection(collection).where("slug", "==", slug).limit(2).get();
  if (taken.docs.some((d) => d.id !== id))
    throw new AdminError("Another item already uses that slug.");
}

async function assertExists(path: string, label: string) {
  if (!(await adminDb().doc(path).get()).exists)
    throw new AdminError(`That ${label} no longer exists.`);
}

const now = () => FieldValue.serverTimestamp();

export async function saveMeditation(input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(
    "admin.meditation.save",
    withId(publishableMeditationSchema),
    input,
    async ({ id, isNew, value }) => {
      await Promise.all([
        assertSlugFree("meditations", value.slug, id),
        assertExists(`categories/${value.categoryId}`, "category"),
        assertExists(`instructors/${value.instructorId}`, "instructor"),
      ]);
      const ref = adminDb().doc(`meditations/${id}`);
      if (isNew) await ref.create({ ...value, playCount: 0, createdAt: now(), updatedAt: now() });
      else await ref.update({ ...value, updatedAt: now() });
      return { id };
    },
  );
}

export async function setMeditationFlag(input: unknown): Promise<ActionResult> {
  const schema = z.object({
    id: idSchema,
    field: z.enum(["isPublished", "isFeatured"]),
    value: z.boolean(),
  });
  return run("admin.meditation.flag", schema, input, async ({ id, field, value }) => {
    const ref = adminDb().doc(`meditations/${id}`);
    const doc = await ref.get();
    if (!doc.exists) throw new AdminError("That meditation no longer exists.");
    if (field === "isPublished" && value && !(doc.get("audioURL") && doc.get("thumbnailURL")))
      throw new AdminError("Add audio and a thumbnail before publishing.");
    await ref.update({ [field]: value, updatedAt: now() });
    return undefined;
  });
}

/** Uploaded files are removed by the onMeditationDeleted Cloud Function. */
export async function deleteMeditation(input: unknown): Promise<ActionResult> {
  return run("admin.meditation.delete", z.object({ id: idSchema }), input, async ({ id }) => {
    const used = await adminDb()
      .collectionGroup("programDays")
      .where("meditationIds", "array-contains", id)
      .limit(1)
      .get();
    if (!used.empty)
      throw new AdminError("A program uses this meditation. Remove it from the program first.");
    await adminDb().doc(`meditations/${id}`).delete();
    return undefined;
  });
}

export async function saveCategory(input: unknown): Promise<ActionResult<{ id: string }>> {
  return run("admin.category.save", withId(categorySchema), input, async ({ id, isNew, value }) => {
    await assertSlugFree("categories", value.slug, id);
    const ref = adminDb().doc(`categories/${id}`);
    if (isNew) await ref.create({ ...value, createdAt: now() });
    else await ref.update(value);
    return { id };
  });
}

export async function deleteCategory(input: unknown): Promise<ActionResult> {
  return run("admin.category.delete", z.object({ id: idSchema }), input, async ({ id }) => {
    const db = adminDb();
    const [meditations, programs] = await Promise.all(
      ["meditations", "programs"].map((c) =>
        db.collection(c).where("categoryId", "==", id).count().get(),
      ),
    );
    const inUse = (meditations?.data().count ?? 0) + (programs?.data().count ?? 0);
    if (inUse > 0)
      throw new AdminError(
        `${inUse} item${inUse === 1 ? " uses" : "s use"} this category. Move them to another one first.`,
      );
    await db.doc(`categories/${id}`).delete();
    return undefined;
  });
}

export async function saveProgram(input: unknown): Promise<ActionResult<{ id: string }>> {
  return run("admin.program.save", withId(programSchema), input, async ({ id, isNew, value }) => {
    await Promise.all([
      assertSlugFree("programs", value.slug, id),
      assertExists(`categories/${value.categoryId}`, "category"),
    ]);
    const db = adminDb();
    const ref = db.doc(`programs/${id}`);
    const { days, ...program } = value;
    const existing = await ref.collection("programDays").select().get();
    const batch = db.batch();
    const doc = {
      ...program,
      durationDays: days.length,
      sessionCount: days.reduce((n, d) => n + d.meditationIds.length + d.exerciseIds.length, 0),
      updatedAt: now(),
    };
    if (isNew) batch.create(ref, { ...doc, createdAt: now() });
    else batch.update(ref, doc);
    const dayId = (n: number) => String(n).padStart(3, "0");
    const keep = new Set(days.map((_, i) => dayId(i + 1)));
    existing.docs.filter((d) => !keep.has(d.id)).forEach((d) => batch.delete(d.ref));
    days.forEach((day, i) =>
      batch.set(ref.collection("programDays").doc(dayId(i + 1)), {
        ...day,
        programId: id,
        dayNumber: i + 1,
      }),
    );
    await batch.commit();
    return { id };
  });
}

export async function deleteProgram(input: unknown): Promise<ActionResult> {
  return run("admin.program.delete", z.object({ id: idSchema }), input, async ({ id }) => {
    await adminDb().recursiveDelete(adminDb().doc(`programs/${id}`));
    return undefined;
  });
}

export async function setMessageStatus(input: unknown): Promise<ActionResult> {
  const schema = z.object({ id: idSchema, status: z.enum(["new", "read"]) });
  return run("admin.message.status", schema, input, async ({ id, status }) => {
    await adminDb().doc(`contactMessages/${id}`).update({ status });
    return undefined;
  });
}
