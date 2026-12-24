/**
 * Runs the project's own firebase-tools.
 *  - Emulator downloads stay in .emulator-cache, because firebase-tools deletes
 *    other versions from the shared cache, which can break other projects.
 *  - JAVA_HOME, when set, wins over whichever `java` comes first on PATH.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const cli = createRequire(import.meta.url).resolve("firebase-tools/lib/bin/firebase.js");
const env = {
  ...process.env,
  FIREBASE_EMULATORS_PATH: path.join(root, ".emulator-cache"),
  // Pass the function list through a file. The default, a request to a random port, can fail at start-up.
  FIREBASE_FUNCTIONS_DISCOVERY_OUTPUT_PATH:
    process.env.FIREBASE_FUNCTIONS_DISCOVERY_OUTPUT_PATH || "true",
  // Loading the functions can take longer than the default ten seconds on a cold disk.
  FUNCTIONS_DISCOVERY_TIMEOUT: process.env.FUNCTIONS_DISCOVERY_TIMEOUT ?? "60",
};
if (env.JAVA_HOME) {
  const key = Object.keys(env).find((k) => k.toLowerCase() === "path") ?? "PATH";
  env[key] = path.join(env.JAVA_HOME, "bin") + path.delimiter + (env[key] ?? "");
}
const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: "inherit",
  cwd: root,
  env,
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 1));
