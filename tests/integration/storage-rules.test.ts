import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { deleteObject, getBytes, listAll, ref, uploadBytes } from "firebase/storage";
import { afterAll, beforeAll, describe, it } from "vitest";
import { admin, testEnv } from "./helpers";

let env: RulesTestEnvironment;
const bytes = new Uint8Array([1, 2, 3]);
const png = { contentType: "image/png" };
const guest = () => env.unauthenticatedContext().storage();
const as = (uid: string, claims = {}) => env.authenticatedContext(uid, claims).storage();

beforeAll(async () => {
  env = await testEnv();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "meditations/live"), { isPublished: true });
    await setDoc(doc(ctx.firestore(), "meditations/draft"), { isPublished: false });
    for (const path of [
      "library/images/a.png",
      "meditations/live/a.png",
      "meditations/draft/a.png",
      "users/alice/avatar/picture",
    ])
      await uploadBytes(ref(ctx.storage(), path), bytes, png);
  });
});
afterAll(() => env.cleanup());

describe("media", () => {
  it("is public only when shared or published", async () => {
    await assertSucceeds(getBytes(ref(guest(), "library/images/a.png")));
    await assertSucceeds(getBytes(ref(guest(), "meditations/live/a.png")));
    await assertFails(getBytes(ref(guest(), "meditations/draft/a.png")));
    await assertSucceeds(getBytes(ref(as("root", admin), "meditations/draft/a.png")));
    await assertFails(listAll(ref(guest(), "library")));
  });
  it("can be changed only by administrators, with allowed types", async () => {
    await assertFails(uploadBytes(ref(guest(), "library/x.png"), bytes, png));
    await assertFails(uploadBytes(ref(as("alice"), "meditations/live/x.png"), bytes, png));
    await assertFails(deleteObject(ref(as("alice"), "library/images/a.png")));
    await assertSucceeds(
      uploadBytes(ref(as("root", admin), "meditations/live/x.mp3"), bytes, {
        contentType: "audio/mpeg",
      }),
    );
    await assertFails(
      uploadBytes(ref(as("root", admin), "meditations/live/x.html"), bytes, {
        contentType: "text/html",
      }),
    );
    await assertFails(
      uploadBytes(ref(as("root", admin), "meditations/live/x.svg"), bytes, {
        contentType: "image/svg+xml",
      }),
    );
  });
});

describe("profile pictures", () => {
  const path = "users/alice/avatar/picture";
  it("are private to their owner", async () => {
    await assertSucceeds(getBytes(ref(as("alice"), path)));
    await assertFails(getBytes(ref(as("bob"), path)));
    await assertFails(getBytes(ref(guest(), path)));
    await assertFails(getBytes(ref(as("root", admin), path)));
    await assertFails(uploadBytes(ref(as("bob"), path), bytes, png));
  });
  it("must be images under 3 MB", async () => {
    await assertSucceeds(uploadBytes(ref(as("alice"), path), bytes, png));
    await assertFails(
      uploadBytes(ref(as("alice"), path), bytes, { contentType: "application/pdf" }),
    );
    await assertFails(
      uploadBytes(ref(as("alice"), path), new Uint8Array(3 * 1024 * 1024 + 1), png),
    );
  });
});
