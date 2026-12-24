"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bell, BellOff, Pause, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/form";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/contexts/auth-context";
import { usePlayer } from "@/hooks/use-player";
import { BREATHING_TECHNIQUES } from "@/lib/constants/breathing";
import { formatClock, plural } from "@/lib/utils";
import {
  breathStateAt,
  PHASE_LIMITS,
  sessionSeconds,
  type BreathPattern,
  type BreathPhaseName,
} from "@/lib/utils/breathing";
import { newSessionId, SessionTracker } from "@/services/activity.service";
import { useBreathSound } from "./use-breath-sound";

const PHASES: Record<BreathPhaseName, { label: string; field: string }> = {
  inhale: { label: "Breathe in", field: "Breathe in" },
  hold: { label: "Hold", field: "Hold" },
  exhale: { label: "Breathe out", field: "Breathe out" },
  rest: { label: "Rest", field: "Rest" },
};
const MINUTES = [1, 2, 3, 5, 10];
const clockSeconds = () => performance.now() / 1000;

type RunState = { status: "idle" | "running" | "paused" | "done"; elapsed: number };
type RunAction =
  | { type: "start" | "pause" | "resume" | "reset" }
  | { type: "tick"; elapsed: number; total: number };

function reducer(state: RunState, action: RunAction): RunState {
  switch (action.type) {
    case "start":
      return { status: "running", elapsed: 0 };
    case "pause":
      return state.status === "running" ? { ...state, status: "paused" } : state;
    case "resume":
      return state.status === "paused" ? { ...state, status: "running" } : state;
    case "reset":
      return { status: "idle", elapsed: 0 };
    case "tick":
      if (state.status !== "running") return state;
      return action.elapsed >= action.total
        ? { status: "done", elapsed: action.total }
        : { ...state, elapsed: action.elapsed };
  }
}

export function BreathingExercise() {
  const [techniqueId, setTechniqueId] = useState("box");
  const technique =
    BREATHING_TECHNIQUES.find((t) => t.id === techniqueId) ?? BREATHING_TECHNIQUES[0]!;
  const [pattern, setPattern] = useState<BreathPattern>(technique.pattern);
  const [minutes, setMinutes] = useState(3);
  const [sound, setSound] = useState(true);
  const [{ status, elapsed }, dispatch] = useReducer(reducer, { status: "idle", elapsed: 0 });
  const { status: authStatus } = useAuth();
  const reduceMotion = useReducedMotion();
  const chime = useBreathSound();
  const tracker = useRef<SessionTracker | null>(null);
  const elapsedRef = useRef(0);

  const total = sessionSeconds(pattern, minutes);
  const state = breathStateAt(pattern, elapsed, total);
  const locked = status === "running" || status === "paused";

  // Time comes from the clock, not from counting ticks, so a throttled background tab stays accurate.
  useEffect(() => {
    if (status !== "running") return;
    const origin = clockSeconds() - elapsedRef.current;
    const timer = setInterval(() => {
      elapsedRef.current = clockSeconds() - origin;
      dispatch({ type: "tick", elapsed: elapsedRef.current, total });
    }, 100);
    return () => clearInterval(timer);
  }, [status, total]);

  // Keep the screen on while breathing, where the browser allows it.
  useEffect(() => {
    if (status !== "running" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let cancelled = false;
    navigator.wakeLock.request("screen").then(
      (l) => {
        if (cancelled) void l.release();
        else lock = l;
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      void lock?.release();
    };
  }, [status]);

  const { phase, cycles } = state;
  useEffect(() => {
    if (status === "running" && sound) chime(phase);
  }, [status, phase, cycles, sound, chime]);

  useEffect(() => {
    if (status !== "done") return;
    if (sound) chime("done");
    void tracker.current?.save(total, 0, true).then((result) => {
      if (result === "completed") toast.success("Added to your practice history.");
    });
    tracker.current = null;
    // Runs once per completion: `sound` and `total` can't change while a session is locked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const saveUnfinished = useCallback(() => {
    if (elapsedRef.current >= 10) void tracker.current?.save(elapsedRef.current, 0, true);
    tracker.current = null;
  }, []);
  useEffect(() => saveUnfinished, [saveUnfinished]);

  function start() {
    usePlayer.getState().pause();
    elapsedRef.current = 0;
    tracker.current =
      authStatus === "signed-in"
        ? new SessionTracker({
            sessionId: newSessionId(),
            kind: "breathing",
            itemId: technique.id,
            plannedSeconds: total,
          })
        : null;
    dispatch({ type: "start" });
  }
  function reset() {
    saveUnfinished();
    elapsedRef.current = 0;
    dispatch({ type: "reset" });
  }

  const large = phase === "inhale" || phase === "hold";
  const active = status === "running" || status === "paused";
  const scale = active ? (large ? 1 : 0.55) : 0.72;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
      <section
        aria-label="Breathing guide"
        className="flex flex-col items-center rounded-[2rem] bg-lavender/70 px-5 py-10 text-lavender-foreground sm:py-14"
      >
        {status === "done" ? (
          <div
            role="status"
            className="flex min-h-96 flex-col items-center justify-center text-center"
          >
            <h2 className="heading-display text-4xl">Well done</h2>
            <p className="mt-4 max-w-xs text-lg">
              {plural(state.cycles, "breath")} of {technique.name} in {formatClock(total)}.
            </p>
            <p className="mt-2 max-w-xs">Notice how you feel before you move on.</p>
            {authStatus === "signed-out" && (
              <p className="mt-4 max-w-xs text-sm">
                Sign in next time to add sessions to your history.
              </p>
            )}
            <div className="mt-8 flex gap-3">
              <Button onClick={start}>
                <Play className="fill-current" /> Go again
              </Button>
              <Button variant="outline" onClick={reset}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div
              className="relative grid size-[min(19rem,72vw)] place-items-center sm:size-88"
              data-testid="breathing-circle"
            >
              <div
                aria-hidden
                className="absolute inset-0 rounded-full border-2 border-dashed border-lavender-foreground/25"
              />
              <motion.div
                aria-hidden
                className="absolute inset-0 rounded-full bg-lavender-foreground/18"
                animate={{ scale: reduceMotion ? 0.8 : scale }}
                transition={{
                  duration: active
                    ? phase === "inhale" || phase === "exhale"
                      ? state.phaseSeconds
                      : 0.2
                    : 0.6,
                  ease: "easeInOut",
                }}
              />
              <div className="relative text-center">
                <p
                  className="heading-display text-3xl"
                  aria-live="assertive"
                  aria-atomic
                  data-testid="phase"
                >
                  {active ? PHASES[phase].label : "Ready"}
                </p>
                {active && (
                  <p aria-hidden className="mt-1 text-5xl font-semibold tabular-nums">
                    {state.countdown}
                  </p>
                )}
              </div>
            </div>
            <p className="mt-6 tabular-nums">
              {active
                ? `${formatClock(state.remaining)} left, breath ${cycles + 1}`
                : `${formatClock(total)} in total`}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {status === "idle" && (
                <Button size="lg" onClick={start}>
                  <Play className="fill-current" /> Start
                </Button>
              )}
              {status === "running" && (
                <Button size="lg" onClick={() => dispatch({ type: "pause" })}>
                  <Pause className="fill-current" /> Pause
                </Button>
              )}
              {status === "paused" && (
                <Button size="lg" onClick={() => dispatch({ type: "resume" })}>
                  <Play className="fill-current" /> Resume
                </Button>
              )}
              {active && (
                <Button size="lg" variant="outline" onClick={reset}>
                  <RotateCcw /> Reset
                </Button>
              )}
              <Button
                size="lg"
                variant="ghost"
                aria-pressed={sound}
                onClick={() => setSound(!sound)}
              >
                {sound ? <Bell /> : <BellOff />} Sound {sound ? "on" : "off"}
              </Button>
            </div>
          </>
        )}
      </section>

      <div className="space-y-8">
        <ChoicePills
          legend="Technique"
          value={techniqueId}
          disabled={locked}
          options={BREATHING_TECHNIQUES.map((t) => ({ value: t.id, label: t.name }))}
          onChange={(id) => {
            setTechniqueId(id);
            setPattern(BREATHING_TECHNIQUES.find((t) => t.id === id)!.pattern);
            reset();
          }}
        />
        <section>
          <h2 className="heading-display text-2xl">{technique.name}</h2>
          <p className="mt-2 text-muted-foreground">{technique.description}</p>
          <ol className="mt-4 list-decimal space-y-1.5 pl-5">
            {technique.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
        <ChoicePills
          legend="How long?"
          value={minutes}
          disabled={locked}
          options={MINUTES.map((m) => ({ value: m, label: `${m} min` }))}
          onChange={(m) => {
            setMinutes(m);
            reset();
          }}
        />
        <details className="rounded-3xl border bg-card p-5">
          <summary className="cursor-pointer rounded-sm font-semibold">Adjust the timing</summary>
          <div className="mt-5 space-y-5">
            {(Object.keys(PHASE_LIMITS) as BreathPhaseName[]).map((name) => (
              <div key={name}>
                <p className="mb-1 flex justify-between text-sm font-semibold">
                  {PHASES[name].field}{" "}
                  <span className="font-normal text-muted-foreground tabular-nums">
                    {plural(pattern[name], "second")}
                  </span>
                </p>
                <Slider
                  label={`${PHASES[name].field} seconds`}
                  disabled={locked}
                  value={[pattern[name]]}
                  step={1}
                  {...PHASE_LIMITS[name]}
                  valueText={plural(pattern[name], "second")}
                  onValueChange={([v]) => setPattern({ ...pattern, [name]: v ?? pattern[name] })}
                />
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              disabled={locked}
              onClick={() => setPattern(technique.pattern)}
            >
              Restore original timing
            </Button>
          </div>
        </details>
      </div>
    </div>
  );
}
