import { describe, expect, it } from "vitest";
import { nextReminder } from "../../functions/src/lib/schedule";

const at = (iso: string) => new Date(iso);
const on = (frequency: "daily" | "weekdays" | "weekends", reminderTime = "08:00") => ({
  remindersEnabled: true,
  reminderTime,
  frequency,
});

describe("reminder schedule", () => {
  it("uses today if the time hasn't passed, otherwise tomorrow", () => {
    expect(nextReminder(on("daily"), "America/New_York", at("2026-01-05T12:00:00Z"))).toEqual(
      at("2026-01-05T13:00:00Z"),
    );
    expect(nextReminder(on("daily"), "America/New_York", at("2026-01-05T13:00:00Z"))).toEqual(
      at("2026-01-06T13:00:00Z"),
    );
  });
  it("keeps the same local time across daylight saving", () => {
    expect(nextReminder(on("daily"), "America/New_York", at("2026-03-07T14:00:00Z"))).toEqual(
      at("2026-03-08T12:00:00Z"),
    );
    expect(nextReminder(on("daily"), "Europe/London", at("2026-10-24T08:00:00Z"))).toEqual(
      at("2026-10-25T08:00:00Z"),
    );
  });
  it("skips days that weren't chosen", () => {
    expect(nextReminder(on("weekdays"), "UTC", at("2026-01-02T09:00:00Z"))).toEqual(
      at("2026-01-05T08:00:00Z"),
    );
    expect(nextReminder(on("weekends"), "UTC", at("2026-01-05T09:00:00Z"))).toEqual(
      at("2026-01-10T08:00:00Z"),
    );
  });
  it("judges the weekday in the person's time zone", () => {
    // Sunday evening in UTC is already Monday in Auckland.
    expect(nextReminder(on("weekdays"), "Pacific/Auckland", at("2026-01-04T18:00:00Z"))).toEqual(
      at("2026-01-04T19:00:00Z"),
    );
  });
  it("returns nothing when off or invalid", () => {
    expect(nextReminder({ ...on("daily"), remindersEnabled: false }, "UTC", new Date())).toBeNull();
    expect(nextReminder(on("daily", "25:00"), "UTC", new Date())).toBeNull();
    expect(nextReminder(on("daily"), "Nowhere/Land", new Date())).toBeNull();
  });
});
