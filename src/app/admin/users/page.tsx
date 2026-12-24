import Link from "next/link";
import { UserStatusButton } from "@/components/admin/actions";
import { Button } from "@/components/ui/button";
import { Badge, PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { listUsers } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Manage users");

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const admin = await requireAdmin();
  const { page } = await searchParams;
  const { users, nextPageToken } = await listUsers(
    typeof page === "string" ? page.slice(0, 1000) : undefined,
  );
  const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
  return (
    <>
      <PageHeader title="Users">
        Account details only. Journals, history and favorites stay private to each person.
      </PageHeader>
      <ul className="mt-8 divide-y rounded-3xl border bg-card px-5">
        {users.map((u) => (
          <li key={u.uid} className="flex flex-wrap items-center gap-4 py-4">
            <div className="min-w-52 flex-1">
              <p className="font-semibold">{u.name || "No name"}</p>
              <p className="text-sm break-all text-muted-foreground">{u.email}</p>
              <p className="text-sm text-muted-foreground">
                Joined <time dateTime={u.createdAt}>{date.format(new Date(u.createdAt))}</time>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {u.isAdmin && <Badge tone="lavender">Admin</Badge>}
              {!u.emailVerified && <Badge tone="outline">Email not confirmed</Badge>}
              <Badge tone={u.disabled ? "sand" : "sage"}>
                {u.disabled ? "Disabled" : "Active"}
              </Badge>
            </div>
            {!u.isAdmin && u.uid !== admin.uid && (
              <UserStatusButton uid={u.uid} email={u.email} disabled={u.disabled} />
            )}
          </li>
        ))}
      </ul>
      {nextPageToken && (
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link href={`/admin/users?page=${encodeURIComponent(nextPageToken)}`}>Next page</Link>
          </Button>
        </div>
      )}
    </>
  );
}
