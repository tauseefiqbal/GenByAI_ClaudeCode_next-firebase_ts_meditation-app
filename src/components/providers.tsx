"use client";

import { useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { usePlayer } from "@/hooks/use-player";

/** The player bundle loads only once something is played. */
const PlayerDock = dynamic(() => import("@/components/audio-player/player-dock"), { ssr: false });

function PlayerHost() {
  const { status } = useAuth();
  const hasTrack = usePlayer((s) => s.track !== null);
  const setTracking = usePlayer((s) => s.setTracking);
  useEffect(() => {
    if (status !== "loading") setTracking(status === "signed-in");
  }, [status, setTracking]);
  return hasTrack ? <PlayerDock /> : null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          {children}
          <PlayerHost />
          <Toaster position="top-center" toastOptions={{ className: "!rounded-2xl !font-sans" }} />
        </AuthProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
