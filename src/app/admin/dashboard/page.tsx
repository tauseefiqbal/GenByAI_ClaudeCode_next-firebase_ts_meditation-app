import Link from "next/link";
import { RankedBars } from "@/components/dashboard/charts-lazy";
import { Card, PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { getOverview } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Admin");

export default async function AdminDashboardPage() {
  await requireAdmin();
  const o = await getOverview();
  const stats = [
    ["Registered users", o.users],
    ["Meditations", o.meditations],
    ["Programs", o.programs],
    ["Completed sessions", o.completedSessions],
  ] as const;
  return (
    <>
      <PageHeader title="Overview" />
      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border bg-border lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-card p-6">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="heading-display mt-2 text-3xl">{value.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>
      {o.newMessages > 0 && (
        <p className="mt-6 rounded-3xl bg-sand p-5">
          <Link href="/admin/messages" className="font-semibold underline underline-offset-4">
            {o.newMessages} unread contact {o.newMessages === 1 ? "message" : "messages"}
          </Link>
        </p>
      )}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <RankedBars
          title="Popular categories"
          note="Completed sessions, all time"
          unit="Sessions"
          data={o.popularCategories.map((c) => ({ name: c.name, value: c.completed }))}
        />
        <Card>
          <h2 className="heading-display text-2xl">Most played</h2>
          <ol className="mt-5 divide-y">
            {o.mostPlayed.map((m) => (
              <li key={m.id} className="flex justify-between gap-4 py-3">
                <Link
                  href={`/admin/meditations/${m.id}`}
                  className="rounded-sm font-semibold hover:underline"
                >
                  {m.title}
                </Link>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {m.playCount.toLocaleString("en-US")} plays
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      <Card className="mt-6">
        <h2 className="heading-display text-2xl">Recent activity</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Daily totals for everyone, in UTC. Individual histories stay private.
        </p>
        {o.recentDays.length === 0 ? (
          <p className="mt-5 text-muted-foreground">No activity recorded yet.</p>
        ) : (
          <div
            className="mt-5 overflow-x-auto"
            role="region"
            aria-label="Recent activity"
            tabIndex={0}
          >
            <table className="w-full min-w-96 text-left">
              <thead className="text-sm text-muted-foreground">
                <tr>
                  {["Date", "New users", "Plays", "Completed"].map((h, i) => (
                    <th key={h} scope="col" className={`py-2 font-medium ${i ? "text-right" : ""}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y border-t tabular-nums">
                {[...o.recentDays].reverse().map((d) => (
                  <tr key={d.date}>
                    <th scope="row" className="py-2.5 font-medium">
                      {d.date}
                    </th>
                    <td className="text-right">{d.signups}</td>
                    <td className="text-right">{d.plays}</td>
                    <td className="text-right">{d.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
