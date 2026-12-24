"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteCategory,
  deleteMeditation,
  deleteProgram,
  setMeditationFlag,
  setMessageStatus,
} from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/overlays";
import type { ActionResult } from "@/types";

const OFFLINE = "We couldn't reach the server. Try again.";
const DELETE = { meditation: deleteMeditation, program: deleteProgram, category: deleteCategory };

export function DeleteButton({
  kind,
  id,
  title,
  redirectTo,
}: {
  kind: keyof typeof DELETE;
  id: string;
  title: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="icon" aria-label={`Delete ${title}`}>
          <Trash2 />
        </Button>
      }
      title={`Delete ${title}?`}
      confirmLabel={`Delete ${kind}`}
      description={`This removes the ${kind} for everyone. It can't be undone.`}
      onConfirm={async () => {
        const result: ActionResult = await DELETE[kind]({ id }).catch(() => ({
          ok: false as const,
          error: OFFLINE,
        }));
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(`${title} was deleted.`);
        if (redirectTo) router.push(redirectTo);
      }}
    />
  );
}

export function FlagSwitch({
  id,
  field,
  value,
  label,
}: {
  id: string;
  field: "isPublished" | "isFeatured";
  value: boolean;
  label: string;
}) {
  const [on, setOn] = useState(value);
  const [pending, startTransition] = useTransition();
  return (
    <Switch
      aria-label={label}
      checked={on}
      disabled={pending}
      onCheckedChange={(next) => {
        setOn(next);
        startTransition(async () => {
          const result = await setMeditationFlag({ id, field, value: next }).catch(() => ({
            ok: false as const,
            error: OFFLINE,
          }));
          if (!result.ok) {
            setOn(!next);
            toast.error(result.error);
          }
        });
      }}
    />
  );
}

export function MessageStatusButton({ id, status }: { id: string; status: "new" | "read" }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      className="h-11"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setMessageStatus({
            id,
            status: status === "new" ? "read" : "new",
          }).catch(() => ({ ok: false as const, error: OFFLINE }));
          if (!result.ok) toast.error(result.error);
        })
      }
    >
      Mark as {status === "new" ? "read" : "unread"}
    </Button>
  );
}

/** Goes through the setUserDisabled Cloud Function, which verifies the admin claim itself. */
export function UserStatusButton({
  uid,
  email,
  disabled,
}: {
  uid: string;
  email: string;
  disabled: boolean;
}) {
  const router = useRouter();
  async function apply() {
    try {
      const [{ clientFunctions }, { httpsCallable }] = await Promise.all([
        import("@/lib/firebase/client"),
        import("firebase/functions"),
      ]);
      await httpsCallable(await clientFunctions(), "setUserDisabled")({ uid, disabled: !disabled });
      toast.success(disabled ? "Account enabled." : "Account disabled.");
      router.refresh();
    } catch (error) {
      const { code, message } = error as { code?: string; message?: string };
      toast.error(
        code === "functions/failed-precondition" && message
          ? message
          : "The account wasn't changed. Check that Cloud Functions are deployed, then try again.",
      );
    }
  }
  if (disabled)
    return (
      <Button
        size="sm"
        variant="outline"
        className="h-11"
        aria-label={`Enable ${email}`}
        onClick={() => void apply()}
      >
        Enable
      </Button>
    );
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="outline" className="h-11" aria-label={`Disable ${email}`}>
          Disable
        </Button>
      }
      title="Disable this account?"
      description={`${email} will be signed out and won't be able to sign in until you enable the account again. Their data is kept.`}
      confirmLabel="Disable account"
      onConfirm={apply}
    />
  );
}
