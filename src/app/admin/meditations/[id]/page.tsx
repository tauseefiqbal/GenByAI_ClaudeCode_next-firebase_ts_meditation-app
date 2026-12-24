import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { MeditationForm } from "@/components/admin/meditation-form";
import { PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { getFormOptions, getMeditation } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Edit meditation");

export default async function EditMeditationPage({ params }: PageProps<"/admin/meditations/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [meditation, { categories, instructors }] = await Promise.all([
    isNew ? null : getMeditation(id),
    getFormOptions(),
  ]);
  if (!isNew && !meditation) notFound();
  const options = (list: { id: string; name: string }[]) =>
    list.map(({ id: value, name }) => ({ id: value, name }));
  return (
    <div className="max-w-4xl">
      <PageHeader title={meditation?.title ?? "New meditation"} />
      <MeditationForm
        id={meditation?.id ?? randomUUID()}
        meditation={meditation}
        categories={options(categories)}
        instructors={options(instructors)}
      />
    </div>
  );
}
