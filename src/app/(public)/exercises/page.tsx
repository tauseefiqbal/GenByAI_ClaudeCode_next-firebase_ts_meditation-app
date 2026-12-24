import Link from "next/link";
import { Sparkles } from "lucide-react";
import { ExerciseIcon } from "@/components/exercises/exercise-icon";
import { EmptyState, PageHeader } from "@/components/ui/display";
import { pageMetadata } from "@/lib/metadata";
import { getExercises } from "@/server/content";

export const metadata = pageMetadata(
  "Mindfulness exercises",
  "Short, step-by-step mindfulness activities: grounding, body scan, mindful walking, gratitude and more.",
  "/exercises",
);

export default async function ExercisesPage() {
  const exercises = await getExercises();
  return (
    <div className="container-page py-14 sm:py-20">
      <PageHeader title="Mindfulness exercises">
        Short, hands-on practices. No audio needed, and most take under five minutes.
      </PageHeader>
      {exercises.length === 0 && (
        <EmptyState icon={Sparkles} title="No exercises yet" className="mt-12">
          Check back soon.
        </EmptyState>
      )}
      <ul className="mt-12 grid gap-x-10 border-t md:grid-cols-2">
        {exercises.map((e) => (
          <li key={e.id} className="border-b">
            <Link
              href={`/exercises/${e.slug}`}
              className="group flex items-center gap-5 rounded-2xl py-6"
            >
              <span className="grid size-13 shrink-0 place-items-center rounded-full bg-sage text-sage-foreground">
                <ExerciseIcon name={e.icon} className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="heading-display block text-xl group-hover:underline">
                  {e.title}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{e.summary}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold">{e.estimatedMinutes} min</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
