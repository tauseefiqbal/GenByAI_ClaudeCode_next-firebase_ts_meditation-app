import Link from "next/link";
import { ListChecks, Plus } from "lucide-react";
import { DeleteButton } from "@/components/admin/actions";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { plural } from "@/lib/utils";
import { listAdminPrograms } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Manage programs");

export default async function AdminProgramsPage() {
  await requireAdmin();
  const programs = await listAdminPrograms();
  return (
    <>
      <PageHeader
        title="Programs"
        action={
          <Button asChild>
            <Link href="/admin/programs/new">
              <Plus /> New program
            </Link>
          </Button>
        }
      />
      {programs.length === 0 ? (
        <EmptyState icon={ListChecks} title="No programs yet" className="mt-8">
          Create the first one to get started.
        </EmptyState>
      ) : (
        <ul className="mt-8 divide-y rounded-3xl border bg-card px-5">
          {programs.map((p) => (
            <li key={p.id} className="flex items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/programs/${p.id}`}
                  className="rounded-sm font-semibold hover:underline"
                >
                  {p.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {plural(p.durationDays, "day")}, {plural(p.sessionCount, "session")}
                </p>
              </div>
              <Badge tone={p.isPublished ? "sage" : "sand"}>
                {p.isPublished ? "Published" : "Draft"}
              </Badge>
              <DeleteButton kind="program" id={p.id} title={p.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
