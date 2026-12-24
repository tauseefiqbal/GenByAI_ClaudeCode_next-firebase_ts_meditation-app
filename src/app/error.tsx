"use client";

import { useEffect } from "react";
import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/display";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container-page py-20">
      <EmptyState
        icon={CloudOff}
        title="This page didn't load"
        action={<Button onClick={reset}>Try again</Button>}
      >
        We couldn&apos;t reach the service. Check your connection, or try again in a moment.
        {error.digest && <span className="mt-2 block text-sm">Reference: {error.digest}</span>}
      </EmptyState>
    </div>
  );
}
