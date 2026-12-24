import Link from "next/link";
import { BookOpen, Flame, Heart, Play } from "lucide-react";
import { MinutesChart, RankedBars, StreakChart } from "@/components/dashboard/charts-lazy";
import {
  NotificationList,
  RefreshOnFinish,
  VerifyEmailBanner,
} from "@/components/dashboard/dashboard-live";
import { SessionList } from "@/components/dashboard/session-list";
import { MeditationCard, toTrack } from "@/components/meditation/meditation-card";
import { PlayButton } from "@/components/meditation/play-button";
import { ProgramCard } from "@/components/programs/program-card";
import { Button } from "@/components/ui/button";
import { Card, ProgressBar } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { formatMinutes, plural } from "@/lib/utils";
import { dayKey, hourIn } from "@/lib/utils/dates";
import {
  dailySeries,
  goalProgress,
  liveStreak,
  monthlySeries,
  streakSeries,
  weeklySeries,
} from "@/lib/utils/progress";
import { recommendFor } from "@/lib/utils/recommend";
import { getActivity, getHistory, getStats } from "@/server/activity";
import { getProfile, requireUser } from "@/server/auth";
import { getCatalog, getCategories, getPrograms } from "@/server/content";
import { getFavoriteIds, getNotifications, getUserPrograms } from "@/server/user-data";

export const metadata = privatePage("Dashboard");

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="bg-card p-5 sm:p-6">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="heading-display mt-2 text-3xl">{value}</dd>
      {note && <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>}
    </div>
  );
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser("/dashboard");
  const profile = await getProfile(user.uid);
  const now = new Date();
  const today = dayKey(now, profile.timezone);
  const [
    stats,
    activity,
    { sessions },
    favoriteIds,
    userPrograms,
    notifications,
    catalog,
    categories,
    programs,
    params,
  ] = await Promise.all([
    getStats(user.uid),
    getActivity(user.uid, today),
    getHistory(user.uid, { limit: 5 }),
    getFavoriteIds(user.uid, 12),
    getUserPrograms(user.uid),
    getNotifications(user.uid),
    getCatalog(),
    getCategories(),
    getPrograms(),
    searchParams,
  ]);

  const hour = hourIn(now, profile.timezone);
  const greeting =
    hour < 5
      ? "Still up"
      : hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";
  const secondsToday = activity.find((a) => a.date === today)?.seconds ?? 0;
  const goal = goalProgress(secondsToday, profile.dailyGoalMinutes);
  const week = dailySeries(activity, today, 7);
  const weekMinutes = Math.round(week.reduce((s, d) => s + d.minutes, 0));
  const streak = liveStreak(stats, today);
  const recommendation = recommendFor({
    catalog,
    profile,
    recentIds: sessions.map((s) => s.meditationId),
    day: today,
    hour,
  });
  const byId = new Map(catalog.map((m) => [m.id, m]));
  const favorites = favoriteIds.flatMap((id) => byId.get(id) ?? []).slice(0, 3);
  const active = userPrograms
    .filter((p) => p.status === "active")
    .flatMap((p) => {
      const program = programs.find((x) => x.id === p.programId);
      return program ? [{ program, progress: p }] : [];
    })
    .slice(0, 3);
  const categoryNames: Record<string, string> = {
    breathing: "Breathing",
    exercise: "Exercises",
    ...Object.fromEntries(categories.map((c) => [c.id, c.name])),
  };
  const distribution = Object.entries(stats.categorySeconds)
    .map(([id, s]) => ({ name: categoryNames[id] ?? "Other", value: Math.round(s / 60) }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  return (
    <>
      <RefreshOnFinish />
      {params.denied && (
        <p role="alert" className="mb-6 rounded-3xl bg-sand p-5">
          That page is for administrators.
        </p>
      )}
      <VerifyEmailBanner />
      <NotificationList notifications={notifications} />
      <h1 className="heading-display text-4xl sm:text-5xl">
        {greeting}, {profile.firstName}
      </h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {recommendation && (
          <section className="flex flex-col justify-between rounded-[2rem] bg-sage p-7 text-sage-foreground sm:p-9">
            <div>
              <h2 className="text-sm font-semibold">Today&apos;s suggestion</h2>
              <p className="heading-display mt-3 text-3xl sm:text-4xl">
                <Link
                  href={`/meditations/${recommendation.slug}`}
                  className="rounded-sm hover:underline"
                >
                  {recommendation.title}
                </Link>
              </p>
              <p className="mt-3 max-w-lg">{recommendation.shortDescription}</p>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <PlayButton track={toTrack(recommendation)} label="Start meditation" expand />
              <span className="text-sm">
                {formatMinutes(recommendation.duration)} with {recommendation.instructorName}
              </span>
            </div>
          </section>
        )}
        <Card className="flex flex-col justify-between rounded-[2rem] p-7">
          <div>
            <h2 className="font-semibold">Today&apos;s goal</h2>
            <p className="heading-display mt-3 text-4xl" data-testid="goal-minutes">
              {Math.floor(secondsToday / 60)}{" "}
              <span className="text-xl text-muted-foreground">
                of {profile.dailyGoalMinutes} min
              </span>
            </p>
            <ProgressBar value={goal} label="Progress toward today's goal" className="mt-5 h-3" />
            <p className="mt-3 text-sm text-muted-foreground">
              {goal >= 100
                ? "You've met today's goal."
                : `${plural(Math.ceil(profile.dailyGoalMinutes - secondsToday / 60), "minute")} to go.`}
            </p>
          </div>
          <Link
            href="/settings#goal"
            className="mt-6 w-fit rounded-sm text-sm font-semibold underline underline-offset-4"
          >
            Change goal
          </Link>
        </Card>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border bg-border lg:grid-cols-4">
        <Stat
          label="Total minutes"
          value={Math.round(stats.totalSeconds / 60).toLocaleString("en-US")}
          note={`${weekMinutes} in the last 7 days`}
        />
        <Stat label="Sessions completed" value={stats.completedSessions.toLocaleString("en-US")} />
        <Stat
          label="Current streak"
          value={plural(streak, "day")}
          note={
            streak
              ? `Longest: ${plural(stats.longestStreak, "day")}`
              : "Finish a session to start one"
          }
        />
        <Stat label="Active days" value={stats.activeDays.toLocaleString("en-US")} />
      </dl>

      <section className="mt-6 rounded-3xl border bg-card p-6">
        <h2 className="flex items-center gap-2 font-semibold">
          <Flame aria-hidden className="size-4 text-sage-strong" /> Last 7 days
        </h2>
        <ol className="mt-4 grid grid-cols-7 gap-2 text-center text-sm">
          {week.map((d, i) => (
            <li key={d.label}>
              <span className="text-muted-foreground">{i === 6 ? "Today" : d.label}</span>
              <span
                className={`mx-auto mt-2 grid size-10 place-items-center rounded-full text-xs font-bold sm:size-12 ${d.sessions > 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
              >
                {Math.round(d.minutes)}
                <span className="sr-only"> minutes, {plural(d.sessions, "completed session")}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          Minutes each day. A day counts toward your streak once you finish at least one session.
        </p>
      </section>

      <div className="mt-6">
        <MinutesChart
          series={{
            daily: dailySeries(activity, today, 30),
            weekly: weeklySeries(activity, today, 12),
            monthly: monthlySeries(activity, today, 6),
          }}
        />
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <RankedBars
          title="What you practise"
          note="Minutes by category, all time"
          unit="Minutes"
          data={distribution}
        />
        <StreakChart data={streakSeries(activity, today, 60)} />
      </div>

      <section className="mt-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="heading-display text-3xl">Your programs</h2>
          <Link
            href="/my-programs"
            className="rounded-sm font-semibold underline underline-offset-4"
          >
            See all
          </Link>
        </div>
        {active.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((a) => (
              <ProgramCard key={a.program.id} {...a} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            You&apos;re not following a program.{" "}
            <Link
              href="/programs"
              className="font-semibold text-foreground underline underline-offset-4"
            >
              Find one to start
            </Link>
          </p>
        )}
      </section>

      <section className="mt-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="heading-display text-3xl">Recently played</h2>
          <Link href="/history" className="rounded-sm font-semibold underline underline-offset-4">
            Full history
          </Link>
        </div>
        {sessions.length ? (
          <SessionList sessions={sessions} catalog={catalog} timezone={profile.timezone} />
        ) : (
          <p className="text-muted-foreground">Sessions you play will show up here.</p>
        )}
      </section>

      <section className="mt-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="heading-display text-3xl">Favorites</h2>
          <Link href="/favorites" className="rounded-sm font-semibold underline underline-offset-4">
            Manage favorites
          </Link>
        </div>
        {favorites.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((m) => (
              <MeditationCard key={m.id} meditation={m} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">Tap the heart on any session to keep it here.</p>
        )}
      </section>

      <nav aria-label="Quick actions" className="mt-14 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/meditations">
            <Play aria-hidden /> Explore sessions
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/journal">
            <BookOpen aria-hidden /> Write in your journal
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/settings">
            <Heart aria-hidden /> Update your profile
          </Link>
        </Button>
      </nav>
    </>
  );
}
