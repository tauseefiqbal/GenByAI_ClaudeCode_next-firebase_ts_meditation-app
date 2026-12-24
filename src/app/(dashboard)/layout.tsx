import { AccountNav } from "@/components/dashboard/account-nav";
import { SessionGuard } from "@/components/dashboard/session-guard";

/** Each page calls requireUser() itself: layouts don't re-run on navigation, so they can't guard data. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-8 sm:py-12">
      <SessionGuard />
      <AccountNav />
      <div className="mt-8">{children}</div>
    </div>
  );
}
