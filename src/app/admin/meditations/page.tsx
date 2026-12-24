import Link from "next/link";
import { Plus } from "lucide-react";
import { DeleteButton, FlagSwitch } from "@/components/admin/actions";
import { Artwork } from "@/components/meditation/meditation-card";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/display";
import { DIFFICULTIES } from "@/lib/constants";
import { privatePage } from "@/lib/metadata";
import { formatMinutes } from "@/lib/utils";
import { idSchema } from "@/lib/validations";
import { listMeditations } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Manage meditations");

export default async function AdminMeditationsPage({
  searchParams,
}: PageProps<"/admin/meditations">) {
  await requireAdmin();
  const after = idSchema.safeParse((await searchParams).after).data;
  const { items, nextCursor } = await listMeditations(after);
  return (
    <>
      <PageHeader
        title="Meditations"
        action={
          <Button asChild>
            <Link href="/admin/meditations/new">
              <Plus /> New meditation
            </Link>
          </Button>
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={Plus} title="Nothing here yet" className="mt-8">
          Create the first meditation to get started.
        </EmptyState>
      ) : (
        <ul className="mt-8 divide-y rounded-3xl border bg-card px-5">
          {items.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-4 py-4">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-sage">
                <Artwork src={m.thumbnailURL} sizes="56px" />
              </span>
              <div className="min-w-48 flex-1">
                <Link
                  href={`/admin/meditations/${m.id}`}
                  className="rounded-sm font-semibold hover:underline"
                >
                  {m.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {formatMinutes(m.duration)}, {DIFFICULTIES[m.difficulty]}, {m.playCount} plays
                </p>
              </div>
              <div className="flex items-center gap-5 text-sm">
                <span className="flex items-center gap-2">
                  <FlagSwitch
                    key={`p${m.isPublished}`}
                    id={m.id}
                    field="isPublished"
                    value={m.isPublished}
                    label={`Publish ${m.title}`}
                  />{" "}
                  Published
                </span>
                <span className="flex items-center gap-2">
                  <FlagSwitch
                    key={`f${m.isFeatured}`}
                    id={m.id}
                    field="isFeatured"
                    value={m.isFeatured}
                    label={`Feature ${m.title}`}
                  />{" "}
                  Featured
                </span>
                <DeleteButton kind="meditation" id={m.id} title={m.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 flex justify-center gap-3">
        {after && (
          <Button asChild variant="outline">
            <Link href="/admin/meditations">Back to newest</Link>
          </Button>
        )}
        {nextCursor && (
          <Button asChild variant="outline">
            <Link href={`/admin/meditations?after=${nextCursor}`}>Older</Link>
          </Button>
        )}
      </div>
    </>
  );
}
