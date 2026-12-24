"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authErrorMessage } from "@/services/auth.service";

/** Runs a sign-in or registration, shows its error, and moves on once the session cookie is set. */
export function useAuthAction(next: string) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function run(work: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await work();
      router.replace(next);
      router.refresh();
    } catch (cause) {
      setError(authErrorMessage(cause));
      setBusy(false);
    }
  }
  return { run, error, busy };
}
