import Link from "next/link";
import { ListChecks } from "lucide-react";
import { ProgramCard } from "@/components/programs/program-card";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { requireUser } from "@/server/auth";
import { getPrograms } from "@/server/content";
import { getUserPrograms } from "@/server/user-data";

export const metadata = privatePage("My programs");

export default async function MyProgramsPage() {
  const user = await requireUser("/my-programs");
  const [mine, programs] = await Promise.all([getUserPrograms(user.uid), getPrograms()]);
  const items = mine.flatMap((progress) => {
    const program = programs.find((p) => p.id === progress.programId);
    return program ? [{ program, progress }] : [];
  });
  const groups = [
    { title: "In progress", items: items.filter((i) => i.progress.status === "active") },
    { title: "Completed", items: items.filter((i) => i.progress.status === "completed") },
  ].filter((g) => g.items.length);
  return (
    <>
      <PageHeader
        title="My programs"
        action={
          <Button asChild variant="outline">
            <Link href="/programs">Browse programs</Link>
          </Button>
        }
      />
      {groups.length === 0 && (
        <EmptyState
          icon={ListChecks}
          title="You haven't started a program"
          className="mt-8"
          action={
            <Button asChild>
              <Link href="/programs">Choose a program</Link>
            </Button>
          }
        >
          Programs give you one small practice a day, so you don&apos;t have to choose.
        </EmptyState>
      )}
      {groups.map((g) => (
        <section key={g.title} className="mt-10">
          <h2 className="heading-display mb-5 text-2xl">{g.title}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((i) => (
              <ProgramCard key={i.program.id} {...i} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
