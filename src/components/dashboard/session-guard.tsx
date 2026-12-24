"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";

/**
 * The server trusts the cookie and Firestore trusts the browser's Firebase
 * sign-in. If the browser's side is gone (signed out in another tab, storage
 * cleared), end the cookie session too rather than leave a half-working page.
 */
export function SessionGuard() {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (status !== "signed-out") return;
    void fetch("/api/auth/session", { method: "DELETE" }).finally(() =>
      router.replace(`/login?next=${encodeURIComponent(pathname)}`),
    );
  }, [status, router, pathname]);
  return null;
}
