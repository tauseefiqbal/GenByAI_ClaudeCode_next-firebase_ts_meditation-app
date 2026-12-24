"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, MailWarning, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { usePlayer } from "@/hooks/use-player";
import { clientAuth } from "@/lib/firebase/client";
import { authErrorMessage, sendVerification } from "@/services/auth.service";
import type { AppNotification } from "@/types";

/** Refreshes server-rendered numbers when a session finishes while the page is open. */
export function RefreshOnFinish() {
  const router = useRouter();
  const finished = usePlayer((s) => s.finishedCount);
  const seen = useRef(finished);
  useEffect(() => {
    if (seen.current === finished) return;
    seen.current = finished;
    router.refresh();
  }, [finished, router]);
  return null;
}

export function VerifyEmailBanner() {
  const { user } = useAuth();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [verified, setVerified] = useState(false);
  const unverified = user !== null && !user.emailVerified;

  // They may have just come back from the link in the email.
  useEffect(() => {
    if (!unverified) return;
    const check = () => {
      const current = clientAuth().currentUser;
      void current
        ?.reload()
        .then(() => setVerified(current.emailVerified))
        .catch(() => undefined);
    };
    check();
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [unverified]);

  if (!unverified || verified) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-4 rounded-3xl bg-sand p-5">
      <MailWarning aria-hidden className="size-5" />
      <p className="min-w-52 flex-1">
        {state === "sent" ? (
          "Sent. Check your inbox for the link."
        ) : (
          <>
            Confirm your email address so you can recover your account:{" "}
            <strong className="break-all">{user.email}</strong>
          </>
        )}
      </p>
      {state !== "sent" && (
        <Button
          size="sm"
          variant="outline"
          className="h-11"
          disabled={state === "sending"}
          onClick={async () => {
            setState("sending");
            try {
              await sendVerification();
              setState("sent");
            } catch (error) {
              setState("idle");
              toast.error(authErrorMessage(error));
            }
          }}
        >
          Resend email
        </Button>
      )}
    </div>
  );
}

export function NotificationList({ notifications }: { notifications: AppNotification[] }) {
  const { user } = useAuth();
  const [items, setItems] = useState(notifications.filter((n) => !n.read));
  if (items.length === 0) return null;
  return (
    <ul className="mb-6 space-y-3" aria-label="Notifications">
      {items.map((n) => (
        <li
          key={n.id}
          className="flex items-center gap-4 rounded-3xl bg-lavender p-5 text-lavender-foreground"
        >
          <Bell aria-hidden className="size-5 shrink-0" />
          <p className="flex-1">
            <Link href={n.href} className="font-semibold">
              {n.title}
            </Link>{" "}
            <span className="block text-sm">{n.body}</span>
          </p>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Dismiss: ${n.title}`}
            onClick={async () => {
              if (!user) return;
              setItems((all) => all.filter((x) => x.id !== n.id));
              try {
                await (
                  await import("@/services/user.service")
                ).markNotificationRead(user.uid, n.id);
              } catch {
                setItems((all) => [n, ...all]);
                toast.error("We couldn't dismiss that. Try again.");
              }
            }}
          >
            <X />
          </Button>
        </li>
      ))}
    </ul>
  );
}
