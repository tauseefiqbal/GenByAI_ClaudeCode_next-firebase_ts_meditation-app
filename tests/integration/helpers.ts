import "firebase/compat/auth";
import "firebase/compat/firestore";
import "firebase/compat/storage";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";

export const PROJECT = "demo-stillgrove-test";
export const admin = { admin: true, email_verified: true };

// Files run side by side. The Firestore rules tests wipe the database, so they get their own project.
export const testEnv = (projectId = PROJECT) =>
  initializeTestEnvironment({
    projectId,
    firestore: {
      rules: readFileSync("firebase/firestore.rules", "utf8"),
      host: "127.0.0.1",
      port: 8085,
    },
    storage: {
      rules: readFileSync("firebase/storage.rules", "utf8"),
      host: "127.0.0.1",
      port: 9195,
    },
  });

export const profile = (uid: string, over = {}) => ({
  uid,
  firstName: "Sam",
  lastName: "Lee",
  email: `${uid}@example.com`,
  photoURL: "",
  role: "user",
  experienceLevel: "beginner",
  preferredMeditationDuration: 10,
  interests: [],
  dailyGoalMinutes: 10,
  timezone: "UTC",
  notificationPreferences: { remindersEnabled: false, reminderTime: "08:00", frequency: "daily" },
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});
