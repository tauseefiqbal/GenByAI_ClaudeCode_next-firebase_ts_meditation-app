"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { ConfirmDialog } from "@/components/ui/overlays";
import { AVATAR_TYPES, removeAvatar, uploadAvatar } from "@/services/user.service";

export function AvatarForm({
  uid,
  photoURL,
  name,
}: {
  uid: string;
  photoURL: string;
  name: string;
}) {
  const [url, setUrl] = useState(photoURL);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  return (
    <Card className="flex flex-wrap items-center gap-6">
      <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-sage text-3xl font-bold text-sage-foreground">
        {/* unoptimized: a private picture must not pass through the shared image cache. */}
        {url ? (
          <Image
            src={url}
            alt="Your profile picture"
            fill
            sizes="80px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <span aria-hidden>{name[0]?.toUpperCase()}</span>
        )}
      </span>
      <div className="flex-1">
        <h2 className="font-bold">Profile picture</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          JPG, PNG, WebP or AVIF, up to 3 MB. Only you can see it.
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept={AVATAR_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose a profile picture"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            setUrl(await uploadAvatar(uid, file));
            router.refresh();
            toast.success("Profile picture updated.");
          } catch (error) {
            const code = (error as { code?: string }).code;
            toast.error(code ? "The upload didn't finish. Try again." : (error as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
      <div className="flex gap-2">
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Uploading…" : url ? "Change" : "Upload"}
        </Button>
        {url && (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" disabled={busy}>
                Remove
              </Button>
            }
            title="Remove your picture?"
            description="We'll show your initial instead."
            confirmLabel="Remove picture"
            onConfirm={async () => {
              try {
                await removeAvatar(uid);
                setUrl("");
                router.refresh();
              } catch {
                toast.error("We couldn't remove it. Try again.");
              }
            }}
          />
        )}
      </div>
    </Card>
  );
}
