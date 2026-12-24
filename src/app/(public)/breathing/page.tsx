import { BreathingExercise } from "@/components/breathing/breathing-exercise";
import { PageHeader } from "@/components/ui/display";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "Breathing exercises",
  "Interactive breathing exercises with a visual guide: box breathing, 4-7-8, deep, equal and relaxation breathing.",
  "/breathing",
);

export default function BreathingPage() {
  return (
    <div className="container-page py-14 sm:py-20">
      <PageHeader title="Breathe with the circle">
        Pick a pattern, press start, and follow along.
      </PageHeader>
      <div className="mt-10">
        <BreathingExercise />
      </div>
      <p className="mt-12 max-w-3xl rounded-3xl bg-muted p-6 text-sm">
        <strong>Go gently.</strong> These exercises are for relaxation and aren&apos;t medical
        treatment. If you feel dizzy or uncomfortable, stop and breathe normally. If you&apos;re
        pregnant or have a heart or breathing condition, check with a health professional before
        holding your breath.
      </p>
    </div>
  );
}
