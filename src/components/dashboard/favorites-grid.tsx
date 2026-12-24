"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { MeditationCard } from "@/components/meditation/meditation-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/display";
import { useFavorites } from "@/hooks/use-favorites";
import type { MeditationSummary } from "@/types";

/** Starts from the server's list, then follows the live store so removed items leave at once. */
export function FavoritesGrid({ meditations }: { meditations: MeditationSummary[] }) {
  const ready = useFavorites((s) => s.ready);
  const ids = useFavorites((s) => s.ids);
  const shown = ready ? meditations.filter((m) => ids.has(m.id)) : meditations;
  if (!shown.length)
    return (
      <EmptyState
        icon={Heart}
        title="No favorites yet"
        action={
          <Button asChild>
            <Link href="/meditations">Explore meditations</Link>
          </Button>
        }
      >
        Tap the heart on any session to keep it here.
      </EmptyState>
    );
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((m) => (
        <MeditationCard key={m.id} meditation={m} heading="h2" />
      ))}
    </div>
  );
}
