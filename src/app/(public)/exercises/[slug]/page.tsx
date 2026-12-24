import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExerciseRunner } from "@/components/exercises/exercise-runner";
import { PageHeader } from "@/components/ui/display";
import { pageMetadata } from "@/lib/metadata";
import { getExercises } from "@/server/content";

type Props = PageProps<"/exercises/[slug]">;
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return (await getExercises()).find((e) => e.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const e = await find(props);
  return e
    ? pageMetadata(e.title, e.summary, `/exercises/${e.slug}`)
    : { title: "Exercise not found" };
}

export default async function ExercisePage(props: Props) {
  const exercise = await find(props);
  if (!exercise) notFound();
  return (
    <div className="container-page max-w-4xl py-14 sm:py-20">
      <PageHeader title={exercise.title}>
        {exercise.summary} About {exercise.estimatedMinutes} minutes.
      </PageHeader>
      <div className="mt-10">
        <ExerciseRunner
          exercise={{ id: exercise.id, title: exercise.title, steps: exercise.steps }}
        />
      </div>
    </div>
  );
}
