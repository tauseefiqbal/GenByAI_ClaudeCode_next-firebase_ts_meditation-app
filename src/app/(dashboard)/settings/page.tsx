import { ProfileForm } from "@/components/dashboard/profile-form";
import { ReminderForm } from "@/components/dashboard/reminder-form";
import { AvatarForm } from "@/components/dashboard/avatar-form";
import { PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { getProfile, requireUser } from "@/server/auth";
import { getCategories } from "@/server/content";

export const metadata = privatePage("Settings");

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const [profile, categories] = await Promise.all([getProfile(user.uid), getCategories()]);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" />
      <div className="mt-8 space-y-6">
        <AvatarForm uid={user.uid} photoURL={profile.photoURL} name={profile.firstName} />
        <ProfileForm
          uid={user.uid}
          profile={profile}
          categories={categories.map(({ id, name }) => ({ id, name }))}
          timeZones={Intl.supportedValuesOf("timeZone")}
        />
        <ReminderForm
          uid={user.uid}
          preferences={profile.notificationPreferences}
          timezone={profile.timezone}
        />
      </div>
    </div>
  );
}
