"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/display";
import { useAuth } from "@/contexts/auth-context";
import { formatClock } from "@/lib/utils";
import { newSessionId, SessionTracker } from "@/services/activity.service";
import type { Exercise } from "@/types";

/** One step at a time, at the person's own pace. The timer is a suggestion and never moves them on. */
export function ExerciseRunner({
  exercise,
}: {
  exercise: Pick<Exercise, "id" | "title" | "steps">;
}) {
  const { status } = useAuth();
  const [index, setIndex] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const tracker = useRef<SessionTracker | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { steps } = exercise;
  const step = index === null ? null : steps[index];

  useEffect(() => {
    if (!step || paused || finished) return;
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [step, paused, finished]);

  useEffect(() => {
    if (index !== null || finished) heading.current?.focus();
  }, [index, finished]);

  function go(next: number) {
    setIndex(next);
    setLeft(steps[next]?.seconds ?? 0);
    setPaused(false);
  }
  function start() {
    tracker.current =
      status === "signed-in"
        ? new SessionTracker({ sessionId: newSessionId(), kind: "exercise", itemId: exercise.id })
        : null;
    setFinished(false);
    go(0);
  }
  async function finish() {
    setFinished(true);
    // The server credits no more than the time that really passed.
    const result = await tracker.current?.save(
      steps.reduce((s, x) => s + x.seconds, 0),
      0,
      true,
    );
    tracker.current = null;
    if (result)
      toast.success(
        result === "completed"
          ? "Added to your practice history."
          : "Saved. Take a little longer next time to count it as complete.",
      );
  }

  if (finished)
    return (
      <div className="rounded-[2rem] bg-sage p-8 text-center text-sage-foreground sm:p-14">
        <h2 ref={heading} tabIndex={-1} className="heading-display text-4xl outline-none">
          That&apos;s the whole practice
        </h2>
        <p className="mx-auto mt-4 max-w-sm">
          Notice one thing that feels different from when you started.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button onClick={start}>Do it again</Button>
          <Button asChild variant="outline">
            <Link href="/exercises">More exercises</Link>
          </Button>
        </div>
      </div>
    );

  if (index === null || !step)
    return (
      <div>
        <Button size="lg" onClick={start}>
          <Play className="fill-current" /> Start exercise
        </Button>
        <h2 className="heading-display mt-12 text-2xl">What you&apos;ll do</h2>
        <ol className="mt-5 space-y-5">
          {steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="heading-display text-2xl text-sage-strong">{i + 1}</span>
              <div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="text-muted-foreground">{s.instruction}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );

  const last = index === steps.length - 1;
  return (
    <div className="rounded-[2rem] bg-sage p-6 text-sage-foreground sm:p-12">
      <ProgressBar value={((index + 1) / steps.length) * 100} label="Exercise progress" />
      <p className="mt-3 text-sm">
        Step {index + 1} of {steps.length}
      </p>
      <div className="py-10 text-center">
        <h2
          ref={heading}
          tabIndex={-1}
          className="heading-display text-3xl outline-none sm:text-4xl"
        >
          {step.title}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed">{step.instruction}</p>
        <p className="mt-8 text-4xl font-semibold tabular-nums" role="timer">
          {formatClock(left)}
        </p>
        <p className="mt-1 h-6 text-sm" role="status">
          {left === 0 ? "Move on whenever you're ready." : ""}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline" disabled={index === 0} onClick={() => go(index - 1)}>
          <ArrowLeft /> Back
        </Button>
        <Button variant="ghost" onClick={() => setPaused(!paused)}>
          {paused ? <Play /> : <Pause />} {paused ? "Resume" : "Pause"}
        </Button>
        <Button onClick={() => (last ? void finish() : go(index + 1))}>
          {last ? (
            <>
              Complete <Check />
            </>
          ) : (
            <>
              Next <ArrowRight />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
