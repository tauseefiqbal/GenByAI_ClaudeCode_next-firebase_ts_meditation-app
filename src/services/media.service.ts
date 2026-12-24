"use client";

import { clientStorage } from "@/lib/firebase/client";
import { mediaUrl } from "@/lib/firebase/config";

const IMAGE = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const AUDIO = [
  "audio/mpeg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
];
export const MEDIA = {
  image: { types: IMAGE, maxBytes: 5 * 1024 * 1024, hint: "JPG, PNG, WebP or AVIF, up to 5 MB." },
  audio: {
    types: AUDIO,
    maxBytes: 150 * 1024 * 1024,
    hint: "MP3, M4A, AAC, OGG, WAV or WebM, up to 150 MB.",
  },
};
export type MediaKind = keyof typeof MEDIA;

/** `folder` is "meditations/{id}" (follows its published state) or "library/images" (public). */
export async function uploadMedia(
  folder: string,
  kind: MediaKind,
  file: File,
  onProgress: (percent: number) => void,
) {
  const { types, maxBytes, hint } = MEDIA[kind];
  if (!types.includes(file.type) || file.size >= maxBytes)
    throw new Error(`That file won't work. ${hint}`);
  const [storage, { ref, uploadBytesResumable }] = await Promise.all([
    clientStorage(),
    import("firebase/storage"),
  ]);
  const extension =
    file.name
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "bin";
  // A new name every time, so caches never serve the file it replaces.
  const path = `${folder}/${kind}-${crypto.randomUUID()}.${extension}`;
  const task = uploadBytesResumable(ref(storage, path), file, {
    contentType: file.type,
    cacheControl: "public, max-age=31536000, immutable",
  });
  task.on("state_changed", (s) =>
    onProgress(Math.round((s.bytesTransferred / s.totalBytes) * 100)),
  );
  await task;
  return mediaUrl(path);
}

export function readAudioDuration(file: File) {
  return new Promise<number | null>((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const finish = (value: number | null) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    audio.onloadedmetadata = () =>
      finish(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null);
    audio.onerror = () => finish(null);
    audio.src = url;
  });
}
