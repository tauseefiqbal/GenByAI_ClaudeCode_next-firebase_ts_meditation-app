import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { ProgramForm } from "@/components/admin/program-form";
import { PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { getAdminProgram, getFormOptions } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Edit program");

export default async function EditProgramPage({ params }: PageProps<"/admin/programs/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [found, options] = await Promise.all([
    isNew ? null : getAdminProgram(id),
    getFormOptions(),
  ]);
  if (!isNew && !found) notFound();
  return (
    <div className="max-w-4xl">
      <PageHeader title={found?.program.title ?? "New program"} />
      <ProgramForm
        id={found?.program.id ?? randomUUID()}
        program={found?.program ?? null}
        days={found?.days ?? []}
        categories={options.categories.map(({ id: value, name }) => ({ id: value, name }))}
        meditations={options.meditations}
        exercises={options.exercises}
      />
    </div>
  );
}
