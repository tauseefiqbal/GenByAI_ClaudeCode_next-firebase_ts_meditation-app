import { ListChecks } from "lucide-react";
import { ProgramCard } from "@/components/programs/program-card";
import { EmptyState, PageHeader } from "@/components/ui/display";
import { pageMetadata } from "@/lib/metadata";
import { getPrograms } from "@/server/content";

export const metadata = pageMetadata(
  "Meditation programs",
  "Free day-by-day programs for mindfulness, sleep, stress and building a daily habit.",
  "/programs",
);

export default async function ProgramsPage() {
  const programs = await getPrograms();
  return (
    <div className="container-page py-14 sm:py-20">
      <PageHeader title="Programs">
        One small practice a day. Go at your own pace, because missed days don&apos;t reset
        anything.
      </PageHeader>
      {programs.length === 0 ? (
        <EmptyState icon={ListChecks} title="No programs yet" className="mt-12">
          Check back soon.
        </EmptyState>
      ) : (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {programs.map((p) => (
            <ProgramCard key={p.id} program={p} heading="h2" />
          ))}
        </div>
      )}
    </div>
  );
}
