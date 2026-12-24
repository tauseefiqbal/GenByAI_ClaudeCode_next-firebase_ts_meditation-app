/**
 * The Functions emulator gives a function 30 seconds to load, which a cold disk can
 * exceed the first time. Load the one the tests call before any test depends on it.
 */
export default async function warmUp() {
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(
      "http://127.0.0.1:5011/demo-stillgrove/us-central1/setUserDisabled",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: '{"data":{}}',
      },
    ).catch(() => null);
    if (response?.status === 403) return; // Loaded, and refusing anonymous callers as it should.
  }
  throw new Error(
    "The Functions emulator isn't answering. Start it with `npm run emulators`, or use `npm run test:e2e`.",
  );
}
