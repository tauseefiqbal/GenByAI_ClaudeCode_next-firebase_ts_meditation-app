/**
 * Seeds the catalogue and, on emulators only, demo accounts with sample activity.
 *
 *   npm run seed                    emulators ("demo-" projects)
 *   npm run seed -- --confirm-live  a real project (content only, never accounts)
 *
 * Safe to run again: ids are fixed, and existing play counts and dates are kept.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { dayKey, shiftDay } from "../src/lib/utils/dates";
import { applySession, EMPTY_STATS } from "../src/lib/utils/progress";
import { slugify } from "../src/lib/utils";
import { initAdmin } from "./lib/admin";
import { renderWebp, sceneSvg } from "./lib/artwork";
import { categories, exercises, instructors, meditations, programs, toCues } from "./lib/content";
import { seeded } from "./lib/random";
import { renderWav, type SoundscapeName } from "./lib/soundscapes";

const { projectId, isDemo, mediaUrl } = initAdmin();
const staticMedia = process.argv.includes("--static-media");
if (!isDemo && !process.argv.includes("--confirm-live")) {
  console.error(
    `"${projectId}" is a real project. Run "npm run seed -- --confirm-live" to add content to it.`,
  );
  process.exit(1);
}
const db = getFirestore();
const idOf = (title: string) => slugify(title.replace(/'/g, ""));

/**
 * Media is rendered to .seed-cache first (rendering is CPU-bound and would stall
 * open connections), then uploaded a few files at a time.
 * `--media` renders and uploads everything again.
 * `--static-media` writes files into public/library instead of Firebase Storage (works on Spark plan).
 */
const CACHE = ".seed-cache";
const refresh = process.argv.includes("--media");
interface Media {
  path: string;
  contentType: string;
  render: () => Buffer | Promise<Buffer>;
}
const media = new Map<string, Media>();

function addMedia(item: Media) {
  media.set(item.path, item);
  return staticMedia ? `/${item.path}` : mediaUrl(item.path);
}
const audioUrl = (name: SoundscapeName) =>
  addMedia({
    path: `library/audio/${name}.wav`,
    contentType: "audio/wav",
    render: () => renderWav(name),
  });
const art = (name: string, [palette, kind]: (typeof categories)[number]["art"]) =>
  addMedia({
    path: `library/images/${name}.webp`,
    contentType: "image/webp",
    render: () => renderWebp(sceneSvg({ seed: name, palette, kind, width: 1200, height: 800 })),
  });

async function eachLimit<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (let item = queue.shift(); item; item = queue.shift()) await work(item);
    }),
  );
}

async function uploadMedia() {
  const items = [...media.values()];
  const local = (item: Media) => join(CACHE, item.path);
  await eachLimit(items, 6, async (item) => {
    if (!refresh && existsSync(local(item))) return;
    await mkdir(dirname(local(item)), { recursive: true });
    await writeFile(local(item), await item.render());
  });
  if (staticMedia) {
    let written = 0;
    await eachLimit(items, 6, async (item) => {
      const dest = join("public", item.path);
      if (!refresh && existsSync(dest)) return;
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, await readFile(local(item)));
      written++;
    });
    console.log(`Static media ready in public/: ${items.length} files (${written} written).`);
    return;
  }
  const bucket = getStorage().bucket();
  const [existing] = await bucket.getFiles({ prefix: "library/" });
  const names = new Set(existing.map((f) => f.name));
  const pending = refresh ? items : items.filter((i) => !names.has(i.path));
  await eachLimit(pending, 4, async (item) => {
    await bucket.file(item.path).save(await readFile(local(item)), {
      contentType: item.contentType,
      resumable: false,
      metadata: { cacheControl: "public, max-age=31536000, immutable" },
    });
  });
  console.log(`Media ready: ${items.length} files (${pending.length} uploaded).`);
}

/** Create once with a timestamp, then only refresh the editorial fields. */
async function put(
  path: string,
  data: Record<string, unknown>,
  onCreate: Record<string, unknown> = {},
) {
  const ref = db.doc(path);
  if ((await ref.get()).exists) await ref.update(data);
  else await ref.set({ ...data, createdAt: FieldValue.serverTimestamp(), ...onCreate });
}

async function seedContent() {
  await Promise.all([
    ...categories.map(async (c, i) =>
      put(`categories/${c.id}`, {
        name: c.name,
        slug: c.id,
        description: c.description,
        imageURL: art(`category-${c.id}`, c.art),
        displayOrder: i + 1,
      }),
    ),
    ...instructors.map(async (p) =>
      put(`instructors/${p.id}`, {
        name: p.name,
        bio: p.bio,
        photoURL: art(`guide-${p.id}`, p.art),
        credentialsOrDescription: p.note,
      }),
    ),
    ...exercises.map((e, i) => {
      const steps = e.steps.map(([title, instruction, seconds]) => ({
        title,
        instruction,
        seconds,
      }));
      return put(`exercises/${idOf(e.title)}`, {
        title: e.title,
        slug: idOf(e.title),
        summary: e.summary,
        icon: e.icon,
        displayOrder: i + 1,
        steps,
        estimatedMinutes: Math.max(1, Math.round(steps.reduce((s, x) => s + x.seconds, 0) / 60)),
      });
    }),
    ...meditations.map(async (m, i) => {
      const id = idOf(m.title);
      await put(
        `meditations/${id}`,
        {
          title: m.title,
          slug: id,
          shortDescription: m.short,
          description: m.about,
          kind: m.kind,
          audioMode: "loop",
          duration: m.minutes * 60,
          categoryId: m.category,
          instructorId: m.instructor,
          difficulty: m.difficulty,
          recommendedFor: m.recommendedFor,
          benefits: m.benefits,
          tags: m.tags,
          transcript: toCues(m.lines, m.minutes * 60, m.kind),
          thumbnailURL: art(`meditation-${id}`, m.art),
          audioURL: audioUrl(m.sound),
          isFeatured: m.featured ?? false,
          isPublished: true,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { playCount: 0, createdAt: Timestamp.fromMillis(Date.now() - i * 2 * 86_400_000) },
      );
    }),
  ]);

  const known = new Set([
    ...meditations.map((m) => idOf(m.title)),
    ...exercises.map((e) => idOf(e.title)),
  ]);
  for (const p of programs) {
    const id = idOf(p.title);
    const missing = p.days.flatMap(([, , m, e = []]) => [...m, ...e]).filter((x) => !known.has(x));
    if (missing.length)
      throw new Error(`${p.title} refers to unknown items: ${missing.join(", ")}`);
    await put(`programs/${id}`, {
      title: p.title,
      slug: id,
      description: p.description,
      difficulty: p.difficulty,
      categoryId: p.category,
      thumbnailURL: art(`program-${id}`, p.art),
      durationDays: p.days.length,
      sessionCount: p.days.reduce((n, [, , m, e = []]) => n + m.length + e.length, 0),
      isPublished: true,
      updatedAt: FieldValue.serverTimestamp(),
    });
    const batch = db.batch();
    p.days.forEach(([title, description, meditationIds, exerciseIds = []], i) =>
      batch.set(db.doc(`programs/${id}/programDays/${String(i + 1).padStart(3, "0")}`), {
        programId: id,
        dayNumber: i + 1,
        title,
        description,
        meditationIds,
        exerciseIds,
      }),
    );
    await batch.commit();
  }
}

/** Emulator-only sign-ins. These accounts are never created in a real project. */
const DEMO_USERS = [
  {
    uid: "demo-user",
    email: "demo@stillgrove.test",
    firstName: "Sam",
    lastName: "Demo",
    admin: false,
  },
  {
    uid: "demo-admin",
    email: "admin@stillgrove.test",
    firstName: "Alex",
    lastName: "Admin",
    admin: true,
  },
];
const DEMO_PASSWORD = "stillgrove-demo-1";

async function seedDemoAccounts() {
  const auth = getAuth();
  for (const u of DEMO_USERS) {
    const details = {
      email: u.email,
      password: DEMO_PASSWORD,
      emailVerified: true,
      displayName: `${u.firstName} ${u.lastName}`,
      disabled: false,
    };
    await auth.updateUser(u.uid, details).catch(() => auth.createUser({ uid: u.uid, ...details }));
    await auth.setCustomUserClaims(u.uid, u.admin ? { admin: true } : null);
    await db.doc(`users/${u.uid}`).set({
      uid: u.uid,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      photoURL: "",
      role: u.admin ? "admin" : "user",
      experienceLevel: "beginner",
      preferredMeditationDuration: 10,
      interests: ["stress-relief", "sleep-meditation"],
      dailyGoalMinutes: 10,
      timezone: "America/New_York",
      notificationPreferences: {
        remindersEnabled: false,
        reminderTime: "08:00",
        frequency: "daily",
      },
      createdAt: Timestamp.fromMillis(Date.now() - 90 * 86_400_000),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
}

/** ~10 weeks of history for the demo user, run through the same streak code the app uses. */
async function seedDemoActivity() {
  const user = db.doc("users/demo-user");
  for (const name of [
    "meditationSessions",
    "dailyActivity",
    "stats",
    "userFavorites",
    "userPrograms",
    "journalEntries",
  ])
    await db.recursiveDelete(user.collection(name));
  const rnd = seeded("activity");
  const timezone = "America/New_York";
  const today = dayKey(new Date(), timezone);
  const pool = meditations.filter((m) => m.minutes <= 20 && m.lines);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  let stats = EMPTY_STATS;
  const batch = db.batch();

  for (let ago = 70; ago >= 1; ago--) {
    if (ago > 5 && rnd() < 0.34) continue; // Leaves a five-day streak up to yesterday.
    const day = shiftDay(today, -ago);
    let seconds = 0;
    let sessions = 0;
    for (let n = 0; n < (rnd() < 0.2 ? 2 : 1); n++) {
      const m = pool[Math.floor(rnd() * pool.length)]!;
      const completed = n > 0 || ago <= 5 || rnd() > 0.12;
      const listened = Math.round(m.minutes * 60 * (completed ? 1 : 0.4));
      const startedAt = new Date(`${day}T${n ? "21" : "12"}:15:00Z`);
      stats = applySession(stats, { day, seconds: listened, completed, categoryId: m.category });
      seconds += listened;
      if (completed) sessions++;
      batch.set(user.collection("meditationSessions").doc(`demo-${ago}-${n}`), {
        demo: true, // Keeps sample data out of platform totals.
        kind: "meditation",
        meditationId: idOf(m.title),
        title: m.title,
        slug: idOf(m.title),
        categoryId: m.category,
        categoryName: categoryName.get(m.category),
        plannedSeconds: m.minutes * 60,
        startedAt: Timestamp.fromDate(startedAt),
        updatedAt: Timestamp.fromDate(startedAt),
        completedAt: completed ? Timestamp.fromMillis(startedAt.getTime() + listened * 1000) : null,
        durationSeconds: listened,
        lastPosition: completed ? 0 : listened,
        completionStatus: completed ? "completed" : "partial",
      });
    }
    batch.set(user.collection("dailyActivity").doc(day), { date: day, seconds, sessions });
  }
  batch.set(user.collection("stats").doc("summary"), stats);
  ["put-the-day-down", "drifting-off", "a-kinder-voice"].forEach((id) =>
    batch.set(user.collection("userFavorites").doc(id), {
      meditationId: id,
      createdAt: FieldValue.serverTimestamp(),
    }),
  );
  batch.set(user.collection("userPrograms").doc("7-days-of-mindfulness"), {
    programId: "7-days-of-mindfulness",
    startedAt: Timestamp.fromMillis(Date.now() - 3 * 86_400_000),
    completedAt: null,
    currentDay: 3,
    completedDays: [1, 2],
    status: "active",
    updatedAt: FieldValue.serverTimestamp(),
  });
  await batch.commit();
}

await seedContent();
await uploadMedia();
console.log(
  `Content ready in ${projectId}: ${meditations.length} meditations, ${programs.length} programs, ${exercises.length} exercises.`,
);
if (isDemo) {
  await seedDemoAccounts();
  await seedDemoActivity();
  console.log(
    `Demo accounts (emulator only), password "${DEMO_PASSWORD}": ${DEMO_USERS.map((u) => u.email).join(", ")}`,
  );
}
