"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { ChoicePills, Field, Input, Switch } from "@/components/ui/form";
import { FREQUENCIES } from "@/lib/constants";
import { vapidKey } from "@/lib/firebase/config";
import { remindersSchema } from "@/lib/validations";
import { enablePush, saveReminders } from "@/services/user.service";
import type { NotificationPreferences, ReminderFrequency } from "@/types";

export function ReminderForm({
  uid,
  preferences,
  timezone,
}: {
  uid: string;
  preferences: NotificationPreferences;
  timezone: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(preferences);
  const [busy, setBusy] = useState(false);
  const [pushNote, setPushNote] = useState("");
  const change = (part: Partial<NotificationPreferences>) => setValue({ ...value, ...part });

  async function save() {
    const parsed = remindersSchema.safeParse(value);
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message);
    setBusy(true);
    try {
      await saveReminders(uid, parsed.data);
      router.refresh();
      toast.success(value.remindersEnabled ? "Reminders are on." : "Reminders are off.");
    } catch {
      toast.error("Your reminders weren't saved. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function push() {
    setBusy(true);
    try {
      const result = await enablePush(uid);
      setPushNote(
        {
          enabled: "This browser will show your reminders.",
          denied:
            "Notifications are blocked for this site. You can allow them in your browser's site settings.",
          unavailable:
            "This browser can't show notifications from us. Reminders will still appear on your dashboard.",
        }[result],
      );
    } catch {
      setPushNote("We couldn't turn on browser notifications. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-6">
        <div>
          <h2 id="reminders" className="heading-display text-2xl">
            Reminders
          </h2>
          <p className="mt-1 text-muted-foreground">
            A nudge at a time you choose. Off unless you turn it on.
          </p>
        </div>
        <Switch
          aria-labelledby="reminders"
          checked={value.remindersEnabled}
          onCheckedChange={(remindersEnabled) => change({ remindersEnabled })}
        />
      </div>
      {value.remindersEnabled && (
        <div className="mt-6 space-y-6">
          <Field
            label="Time"
            hint={`In your time zone, ${timezone.replaceAll("_", " ")}.`}
            className="max-w-52"
          >
            {(p) => (
              <Input
                type="time"
                value={value.reminderTime}
                onChange={(e) => change({ reminderTime: e.target.value })}
                {...p}
              />
            )}
          </Field>
          <ChoicePills<ReminderFrequency>
            legend="How often"
            value={value.frequency}
            onChange={(frequency) => change({ frequency })}
            options={(Object.keys(FREQUENCIES) as ReminderFrequency[]).map((f) => ({
              value: f,
              label: FREQUENCIES[f],
            }))}
          />
          <div className="rounded-2xl bg-muted p-5">
            <p>
              Reminders appear on your dashboard.
              {vapidKey && " You can also get them as browser notifications."}
            </p>
            {vapidKey && (
              <Button variant="outline" className="mt-4" disabled={busy} onClick={push}>
                Allow notifications in this browser
              </Button>
            )}
            <p role="status" className="mt-2 text-sm font-medium empty:hidden">
              {pushNote}
            </p>
          </div>
        </div>
      )}
      <Button className="mt-6" disabled={busy} onClick={save}>
        Save reminders
      </Button>
    </Card>
  );
}
