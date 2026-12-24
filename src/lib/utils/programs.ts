import type { UserProgram } from "@/types";

export function programPercent(completedDays: number[], durationDays: number) {
  return durationDays > 0
    ? Math.min(100, Math.round((completedDays.length / durationDays) * 100))
    : 0;
}

/** Marks a day done or not done, and works out the next day to do. */
export function toggleDay(
  progress: Pick<UserProgram, "completedDays">,
  day: number,
  durationDays: number,
) {
  const done = new Set(progress.completedDays.filter((d) => d >= 1 && d <= durationDays));
  if (done.has(day)) done.delete(day);
  else done.add(day);
  const completedDays = [...done].sort((a, b) => a - b);
  let currentDay = 1;
  while (currentDay < durationDays && done.has(currentDay)) currentDay++;
  const status: UserProgram["status"] =
    completedDays.length === durationDays ? "completed" : "active";
  return { completedDays, currentDay, status };
}
