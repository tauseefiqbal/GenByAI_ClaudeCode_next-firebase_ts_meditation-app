import { firebaseConfig } from "@/lib/firebase/config";

export const dynamic = "force-static";

/** Served at the root so Firebase Cloud Messaging can register it for the whole site. */
export function GET() {
  const version = "12.0.0";
  const script = `importScripts("https://www.gstatic.com/firebasejs/${version}/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/${version}/firebase-messaging-compat.js");
firebase.initializeApp(${JSON.stringify(firebaseConfig)});
// Messages with a "notification" payload are displayed by the SDK itself.
firebase.messaging();
`;
  return new Response(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
