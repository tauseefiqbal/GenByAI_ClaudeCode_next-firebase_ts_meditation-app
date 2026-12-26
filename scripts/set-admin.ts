/**
 * Grants or removes administrator access with a custom claim.
 *   npm run admin:grant -- person@example.com
 *   npm run admin:grant -- person@example.com --verify
 *   npm run admin:grant -- person@example.com --revoke
 */
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initAdmin } from "./lib/admin";

const email = process.argv[2];
const revoke = process.argv.includes("--revoke");
const verify = process.argv.includes("--verify");
if (!email?.includes("@")) {
  console.error("Usage: npm run admin:grant -- person@example.com [--verify] [--revoke]");
  process.exit(1);
}
const { projectId } = initAdmin();
const auth = getAuth();
const user = await auth.getUserByEmail(email);
if (!revoke && !user.emailVerified) {
  if (verify) {
    await auth.updateUser(user.uid, { emailVerified: true });
  } else {
    console.error("That person needs to verify their email address first (or pass --verify).");
    process.exit(1);
  }
}
const claims = { ...user.customClaims };
delete claims.admin;
await auth.setCustomUserClaims(user.uid, revoke ? claims : { ...claims, admin: true });
await auth.revokeRefreshTokens(user.uid); // New claims apply from the next sign-in.
const profile = getFirestore().doc(`users/${user.uid}`);
if ((await profile.get()).exists) await profile.update({ role: revoke ? "user" : "admin" });
console.log(
  `${revoke ? "Removed" : "Granted"} admin access in ${projectId}. They need to sign in again.`,
);
