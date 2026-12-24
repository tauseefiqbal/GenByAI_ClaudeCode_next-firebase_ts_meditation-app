"use client";

import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  meditationId,
  title,
  showLabel,
  className,
}: {
  meditationId: string;
  title: string;
  showLabel?: boolean;
  className?: string;
}) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const active = useFavorites((s) => s.ids.has(meditationId));
  const toggle = useFavorites((s) => s.toggle);

  async function onClick() {
    if (status !== "signed-in") {
      toast("Sign in to save favorites.", {
        action: {
          label: "Sign in",
          onClick: () => router.push(`/login?next=${encodeURIComponent(pathname)}`),
        },
      });
      return;
    }
    try {
      const added = await toggle(meditationId);
      toast.success(added ? "Added to your favorites." : "Removed from your favorites.");
    } catch {
      toast.error("That didn't save. Check your connection and try again.");
    }
  }

  return (
    <Button
      variant={showLabel ? "outline" : "ghost"}
      size={showLabel ? "lg" : "icon"}
      aria-pressed={active}
      // Until sign-in is known, a tap would wrongly ask signed-in people to sign in.
      disabled={status === "loading"}
      aria-label={showLabel ? undefined : `Favorite ${title}`}
      onClick={() => void onClick()}
      className={cn("disabled:opacity-100", className)}
    >
      <Heart
        aria-hidden
        className={cn("transition-colors", active && "fill-[#b26e62] text-[#b26e62]")}
      />
      {showLabel && (active ? "Saved to favorites" : "Add to favorites")}
    </Button>
  );
}
