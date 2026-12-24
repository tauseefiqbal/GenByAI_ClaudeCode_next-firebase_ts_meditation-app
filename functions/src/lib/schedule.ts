/** Pure reminder scheduling. No Firebase imports, so it is covered by the root unit tests. */
export interface ReminderSettings {
  remindersEnabled: boolean;
  /** "HH:mm" in the user's time zone. */
  reminderTime: string;
  frequency: "daily" | "weekdays" | "weekends";
}

function wallClock(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return {
    y: get("year"),
    mo: get("month"),
    d: get("day"),
    h: get("hour"),
    mi: get("minute"),
    s: get("second"),
  };
}

function offsetMs(instant: Date, timeZone: string) {
  const w = wallClock(instant, timeZone);
  return Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s) - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant at which clocks in `timeZone` show the given wall time. */
function zonedInstant(y: number, mo: number, d: number, h: number, mi: number, timeZone: string) {
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const guess = new Date(wall - offsetMs(new Date(wall), timeZone));
  // Second pass settles the offset when the first guess landed across a DST change.
  return new Date(wall - offsetMs(guess, timeZone));
}

const allowed = {
  daily: () => true,
  weekdays: (weekday: number) => weekday >= 1 && weekday <= 5,
  weekends: (weekday: number) => weekday === 0 || weekday === 6,
};

/** First reminder strictly after `after`, or null when reminders are off or invalid. */
export function nextReminder(
  settings: ReminderSettings,
  timeZone: string,
  after: Date,
): Date | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(settings.reminderTime);
  if (!settings.remindersEnabled || !match || !(settings.frequency in allowed)) return null;
  let today;
  try {
    today = wallClock(after, timeZone);
  } catch {
    return null; // Unknown time zone.
  }
  for (let i = 0; i <= 8; i++) {
    const day = new Date(Date.UTC(today.y, today.mo - 1, today.d + i));
    if (!allowed[settings.frequency](day.getUTCDay())) continue;
    const at = zonedInstant(
      day.getUTCFullYear(),
      day.getUTCMonth() + 1,
      day.getUTCDate(),
      Number(match[1]),
      Number(match[2]),
      timeZone,
    );
    if (at > after) return at;
  }
  return null;
}
