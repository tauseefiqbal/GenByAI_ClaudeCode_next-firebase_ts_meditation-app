import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import { profile, PROJECT } from "./helpers";

// The functions keep their own copy of the Admin SDK, configured the way the runtime does it.
let sendDueReminders: (now: Date) => Promise<void>;
let db: Firestore;
beforeAll(async () => {
  Object.assign(process.env, {
    GCLOUD_PROJECT: PROJECT,
    FUNCTIONS_EMULATOR: "true",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8085",
    FIREBASE_CONFIG: JSON.stringify({
      projectId: PROJECT,
      storageBucket: `${PROJECT}.appspot.com`,
    }),
  });
  ({ sendDueReminders } = await import(
    /* @vite-ignore */ pathToFileURL("functions/lib/index.js").href
  ));
  const { adminDb } = await import("@/lib/firebase/admin");
  db = adminDb();
});

const on = { remindersEnabled: true, reminderTime: "08:00", frequency: "daily" };

describe("sending reminders", () => {
  it("notifies once and schedules the next day", async () => {
    const uid = randomUUID();
    const now = new Date("2026-05-04T08:02:00Z");
    await db.doc(`users/${uid}`).set(profile(uid, { notificationPreferences: on }));
    await db.doc(`reminderSchedules/${uid}`).set({ nextAt: new Date("2026-05-04T08:00:00Z") });
    await sendDueReminders(now);
    await sendDueReminders(now);
    const notes = await db.collection(`users/${uid}/notifications`).get();
    expect(notes.size).toBe(1);
    const next = (await db.doc(`reminderSchedules/${uid}`).get()).get("nextAt").toDate();
    expect(next).toEqual(new Date("2026-05-05T08:00:00Z"));
  });
  it("sends nothing once reminders are turned off", async () => {
    const uid = randomUUID();
    await db.doc(`users/${uid}`).set(profile(uid));
    await db.doc(`reminderSchedules/${uid}`).set({ nextAt: new Date("2026-05-04T08:00:00Z") });
    await sendDueReminders(new Date("2026-05-04T08:02:00Z"));
    expect((await db.collection(`users/${uid}/notifications`).get()).size).toBe(0);
    expect((await db.doc(`reminderSchedules/${uid}`).get()).exists).toBe(false);
  });
});
