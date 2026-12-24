import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp, type Transaction } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { getStorage } from "firebase-admin/storage";
import { logger, setGlobalOptions } from "firebase-functions/v2";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import {
  onDocumentCreated,
  onDocumentDeleted,
  onDocumentWritten,
} from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { z } from "zod";
import { nextReminder, type ReminderSettings } from "./lib/schedule.js";

initializeApp();
const db = getFirestore();
const isEmulator = process.env.FUNCTIONS_EMULATOR === "true";

setGlobalOptions({ region: "us-central1", maxInstances: 10 });

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

/** Firestore triggers can fire more than once; each event id is applied exactly once. */
async function once(eventId: string, work: (tx: Transaction) => void) {
  const marker = db.doc(`processedEvents/${eventId.replace(/[^\w-]/g, "_")}`);
  await db.runTransaction(async (tx) => {
    if ((await tx.get(marker)).exists) return;
    work(tx);
    tx.set(marker, { expiresAt: Timestamp.fromMillis(Date.now() + 7 * 86_400_000) });
  });
}

function bumpDaily(tx: Transaction, field: "signups" | "plays" | "completed", when: Date) {
  const date = dayOf(when);
  tx.set(
    db.doc(`platformDaily/${date}`),
    { date, [field]: FieldValue.increment(1) },
    { merge: true },
  );
}

/** Play counts and anonymous platform totals. No user id or email leaves the user's own documents. */
export const onSessionWritten = onDocumentWritten(
  "users/{uid}/meditationSessions/{sessionId}",
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!after || after.demo === true) return;
    const started = !before;
    const completed =
      after.completionStatus === "completed" && before?.completionStatus !== "completed";
    if (!started && !completed) return;

    const meditation =
      started && after.kind === "meditation" ? db.doc(`meditations/${after.meditationId}`) : null;
    const canCount = meditation ? (await meditation.get()).exists : false;
    await once(event.id, (tx) => {
      const when = new Date(event.time);
      if (started) bumpDaily(tx, "plays", when);
      if (meditation && canCount) tx.update(meditation, { playCount: FieldValue.increment(1) });
      if (completed) {
        bumpDaily(tx, "completed", when);
        tx.set(
          db.doc("platformStats/summary"),
          {
            completedSessions: FieldValue.increment(1),
            categoryCompletions: { [String(after.categoryId)]: FieldValue.increment(1) },
          },
          { merge: true },
        );
      }
    });
  },
);

export const onUserCreated = onDocumentCreated("users/{uid}", async (event) => {
  await once(event.id, (tx) => bumpDaily(tx, "signups", new Date(event.time)));
});

/** Keeps one server-only document per user with the time of their next reminder. */
export const onReminderSettingsChanged = onDocumentWritten("users/{uid}", async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  const key = (d?: FirebaseFirestore.DocumentData) =>
    d ? JSON.stringify([d.notificationPreferences, d.timezone]) : "";
  if (key(before) === key(after)) return;
  const ref = db.doc(`reminderSchedules/${event.params.uid}`);
  const next = after
    ? nextReminder(
        after.notificationPreferences as ReminderSettings,
        String(after.timezone),
        new Date(),
      )
    : null;
  if (next) await ref.set({ nextAt: Timestamp.fromDate(next) });
  else await ref.delete();
});

const REMINDER = {
  title: "Time for a quiet moment",
  body: "Your meditation is ready whenever you are.",
  href: "/dashboard",
};

async function remind(uid: string, now: Date) {
  const user = await db.doc(`users/${uid}`).get();
  const schedule = db.doc(`reminderSchedules/${uid}`);
  const next = user.exists
    ? nextReminder(
        user.get("notificationPreferences") as ReminderSettings,
        String(user.get("timezone")),
        now,
      )
    : null;
  if (!next) {
    await schedule.delete(); // Consent withdrawn or account gone.
    return;
  }
  // Advance first: a crash then skips one reminder rather than repeating it.
  await schedule.set({ nextAt: Timestamp.fromDate(next) });
  await user.ref
    .collection("notifications")
    .doc(`reminder-${dayOf(now)}`)
    .set({
      ...REMINDER,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  if (isEmulator) return; // Cloud Messaging has no emulator.

  const tokens = (await user.ref.collection("fcmTokens").limit(20).get()).docs;
  if (tokens.length === 0) return;
  const result = await getMessaging().sendEachForMulticast({
    tokens: tokens.map((t) => t.get("token") as string),
    notification: { title: REMINDER.title, body: REMINDER.body },
    webpush: { fcmOptions: { link: REMINDER.href } },
  });
  const stale = [
    "messaging/registration-token-not-registered",
    "messaging/invalid-registration-token",
  ];
  await Promise.all(
    result.responses.map((r, i) =>
      r.error && stale.includes(r.error.code) ? tokens[i]?.ref.delete() : null,
    ),
  );
}

export async function sendDueReminders(now: Date) {
  const due = await db
    .collection("reminderSchedules")
    .where("nextAt", "<=", Timestamp.fromDate(now))
    .orderBy("nextAt")
    .limit(500)
    .get();
  const results = await Promise.allSettled(due.docs.map((d) => remind(d.id, now)));
  const failed = results.filter((r) => r.status === "rejected");
  failed.forEach((r) => logger.error("reminder failed", { reason: String(r.reason) }));
  logger.info("reminders processed", { due: due.size, failed: failed.length });
}

export const sendReminders = onSchedule("every 5 minutes", () => sendDueReminders(new Date()));

/** Contact messages are kept for 12 months. */
export const purgeOldContactMessages = onSchedule("every 24 hours", async () => {
  const cutoff = Timestamp.fromMillis(Date.now() - 365 * 86_400_000);
  const old = await db
    .collection("contactMessages")
    .where("createdAt", "<", cutoff)
    .limit(400)
    .get();
  const batch = db.batch();
  old.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
});

export const onMeditationDeleted = onDocumentDeleted("meditations/{id}", async (event) => {
  await getStorage()
    .bucket()
    .deleteFiles({ prefix: `meditations/${event.params.id}/` });
});

/** Enables or disables an account. Administrators only, and never another administrator or yourself. */
export const setUserDisabled = onCall(
  { enforceAppCheck: process.env.ENFORCE_APP_CHECK === "true" && !isEmulator },
  async (request) => {
    const token = request.auth?.token;
    if (!request.auth || token?.admin !== true || token.email_verified !== true)
      throw new HttpsError("permission-denied", "Administrator access is required.");
    const parsed = z
      .object({ uid: z.string().min(1).max(128), disabled: z.boolean() })
      .safeParse(request.data);
    if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid request.");
    const { uid, disabled } = parsed.data;
    if (uid === request.auth.uid)
      throw new HttpsError("failed-precondition", "You can't change your own account.");
    const target = await getAuth()
      .getUser(uid)
      .catch(() => null);
    if (!target) throw new HttpsError("not-found", "That account no longer exists.");
    if (target.customClaims?.admin === true)
      throw new HttpsError("failed-precondition", "Administrator accounts can't be disabled here.");
    await getAuth().updateUser(uid, { disabled });
    if (disabled) await getAuth().revokeRefreshTokens(uid);
    logger.info("account status changed", { by: request.auth.uid, uid, disabled });
    return { uid, disabled };
  },
);
