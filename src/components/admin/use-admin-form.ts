"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ActionResult } from "@/types";

/** Calls a save action, puts server-side messages next to their fields, and returns to the list. */
export function useAdminSave<T extends FieldValues>(
  setError: UseFormSetError<T>,
  listHref: string,
) {
  const router = useRouter();
  return async (work: () => Promise<ActionResult<{ id: string }>>) => {
    const result = await work().catch(() => ({
      ok: false as const,
      error: "We couldn't reach the server. Your changes are still here.",
      fieldErrors: undefined,
    }));
    if (result.ok) {
      toast.success("Saved.");
      router.push(listHref);
      return;
    }
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {}))
      if (messages?.[0]) setError(field as Path<T>, { message: messages[0] });
    toast.error(result.error);
  };
}
