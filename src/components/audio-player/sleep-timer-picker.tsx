"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { usePlayer } from "@/hooks/use-player";
import { cn } from "@/lib/utils";

const OPTIONS = [15, 30, 45, 60];

/** Sets the same timer as the player, so it can be chosen before anything is playing. */
export function SleepTimerPicker() {
  const running = usePlayer((s) => s.sleepAt !== null);
  const setSleepTimer = usePlayer((s) => s.setSleepTimer);
  const [choice, setChoice] = useState<number | null>(null);
  const active = running ? choice : null;
  return (
    <div role="group" aria-label="Sleep timer" className="flex flex-wrap items-center gap-2">
      <span className="mr-2 font-semibold">Sleep timer</span>
      {OPTIONS.map((m) => (
        <Button
          key={m}
          aria-pressed={active === m}
          className={cn(
            "bg-white/14 px-5 text-[#f3efe2] hover:bg-white/24",
            active === m && "bg-[#f3efe2] text-[#141f33] hover:bg-white",
          )}
          onClick={() => {
            const next = active === m ? null : m;
            setChoice(next);
            setSleepTimer(next);
          }}
        >
          {m} min
        </Button>
      ))}
      <p role="status" className="w-full pt-1 text-sm">
        {active ? `Playback will fade out in ${active} minutes.` : ""}
      </p>
    </div>
  );
}
