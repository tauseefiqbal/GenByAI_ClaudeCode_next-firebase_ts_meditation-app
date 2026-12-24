import Link from "next/link";
import { Inbox } from "lucide-react";
import { MessageStatusButton } from "@/components/admin/actions";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { formatDateTime } from "@/lib/utils/dates";
import { idSchema } from "@/lib/validations";
import { listMessages } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Contact messages");

export default async function AdminMessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await requireAdmin();
  const after = idSchema.safeParse((await searchParams).after).data;
  const { items, nextCursor } = await listMessages(after);
  return (
    <>
      <PageHeader title="Messages">
        From the contact form. Deleted automatically after 12 months.
      </PageHeader>
      {items.length === 0 && (
        <EmptyState icon={Inbox} title="No messages" className="mt-8">
          New messages will show up here.
        </EmptyState>
      )}
      <ul className="mt-8 space-y-4">
        {items.map((m) => (
          <li key={m.id}>
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-bold break-words">
                    {m.subject} {m.status === "new" && <Badge className="ml-1">New</Badge>}
                  </h2>
                  <p className="mt-1 text-sm break-all text-muted-foreground">
                    {m.name},{" "}
                    <a href={`mailto:${m.email}`} className="underline underline-offset-4">
                      {m.email}
                    </a>
                    , {formatDateTime(m.createdAt, "UTC")} UTC
                  </p>
                </div>
                <MessageStatusButton id={m.id} status={m.status} />
              </div>
              <p className="mt-4 max-w-prose break-words whitespace-pre-wrap">{m.message}</p>
            </Card>
          </li>
        ))}
      </ul>
      {nextCursor && (
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link href={`/admin/messages?after=${nextCursor}`}>Older messages</Link>
          </Button>
        </div>
      )}
    </>
  );
}
