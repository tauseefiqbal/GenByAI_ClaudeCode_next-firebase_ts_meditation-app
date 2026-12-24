import type { Metadata } from "next";
import { TabNav } from "@/components/dashboard/account-nav";
import { SessionGuard } from "@/components/dashboard/session-guard";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const LINKS = ["dashboard", "meditations", "programs", "categories", "users", "messages"].map(
  (x) => ({
    href: `/admin/${x}`,
    label: x === "dashboard" ? "Overview" : x[0]!.toUpperCase() + x.slice(1),
  }),
);

/** Navigation only. Every admin page awaits requireAdmin(), and every action checks the claim again. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-8 sm:py-12">
      <SessionGuard />
      <TabNav label="Admin" links={LINKS} />
      <div className="mt-8">{children}</div>
    </div>
  );
}
