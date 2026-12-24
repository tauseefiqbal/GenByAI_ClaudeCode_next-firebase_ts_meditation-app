import { Journal } from "@/components/journal/journal";
import { PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { requireUser } from "@/server/auth";

export const metadata = privatePage("Journal");

export default async function JournalPage() {
  const user = await requireUser("/journal");
  return (
    <>
      <PageHeader title="Journal">
        Private to you. Nobody else can read it, including our administrators.
      </PageHeader>
      <Journal uid={user.uid} />
    </>
  );
}
