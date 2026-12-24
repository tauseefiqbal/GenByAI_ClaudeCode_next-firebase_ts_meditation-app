"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { ChoicePills, Field, Input, Select } from "@/components/ui/form";
import { DIFFICULTIES, DURATION_OPTIONS, GOAL_OPTIONS } from "@/lib/constants";
import { profileSchema, type ProfileInput } from "@/lib/validations";
import { saveProfile } from "@/services/user.service";
import type { Difficulty, UserProfile } from "@/types";

export function ProfileForm({
  uid,
  profile,
  categories,
  timeZones,
}: {
  uid: string;
  profile: UserProfile;
  categories: { id: string; name: string }[];
  timeZones: string[];
}) {
  const router = useRouter();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: profile.firstName,
      lastName: profile.lastName,
      experienceLevel: profile.experienceLevel,
      preferredMeditationDuration: profile.preferredMeditationDuration,
      interests: profile.interests,
      dailyGoalMinutes: profile.dailyGoalMinutes,
      timezone: profile.timezone,
    },
  });
  const zones = timeZones.includes(profile.timezone) ? timeZones : [profile.timezone, ...timeZones];
  async function onSubmit(values: ProfileInput) {
    try {
      await saveProfile(uid, values);
      reset(values);
      router.refresh();
      toast.success("Your settings are saved.");
    } catch {
      toast.error("Your settings weren't saved. Check your connection and try again.");
    }
  }
  const minutes = (n: number) => ({ value: n, label: `${n} min` });
  return (
    <Card>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <h2 className="heading-display text-2xl sm:col-span-2">About you</h2>
          <Field label="First name" error={errors.firstName?.message}>
            {(p) => <Input autoComplete="given-name" {...p} {...register("firstName")} />}
          </Field>
          <Field label="Last name" error={errors.lastName?.message}>
            {(p) => <Input autoComplete="family-name" {...p} {...register("lastName")} />}
          </Field>
          <Field
            label="Email"
            hint="Your sign-in address. Contact us to change it."
            className="sm:col-span-2"
          >
            {(p) => <Input readOnly value={profile.email} {...p} />}
          </Field>
          <Field
            label="Time zone"
            hint="Sets when your day begins and ends for goals and streaks."
            error={errors.timezone?.message}
            className="sm:col-span-2"
          >
            {(p) => (
              <Select {...p} {...register("timezone")}>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="space-y-6 border-t pt-8">
          <h2 id="goal" className="heading-display text-2xl">
            Your practice
          </h2>
          <Controller
            control={control}
            name="dailyGoalMinutes"
            render={({ field }) => (
              <ChoicePills
                legend="Daily goal"
                options={GOAL_OPTIONS.map(minutes)}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="preferredMeditationDuration"
            render={({ field }) => (
              <ChoicePills
                legend="Usual session length"
                options={DURATION_OPTIONS.map(minutes)}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="experienceLevel"
            render={({ field }) => (
              <ChoicePills<Difficulty>
                legend="Experience"
                options={(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => ({
                  value: d,
                  label: DIFFICULTIES[d],
                }))}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="interests"
            render={({ field }) => (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Interests</legend>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <label
                      key={c.id}
                      className="cursor-pointer rounded-full border border-input/60 px-4 py-2 text-sm font-medium hover:bg-muted has-checked:border-sage-strong has-checked:bg-sage has-checked:text-sage-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={field.value.includes(c.id)}
                        onChange={(e) =>
                          field.onChange(
                            e.target.checked
                              ? [...field.value, c.id]
                              : field.value.filter((x) => x !== c.id),
                          )
                        }
                      />
                      {field.value.includes(c.id) && <span aria-hidden>✓ </span>}
                      {c.name}
                    </label>
                  ))}
                </div>
                {errors.interests && (
                  <p role="alert" className="mt-2 text-sm text-destructive">
                    Choose up to 12 interests.
                  </p>
                )}
              </fieldset>
            )}
          />
        </div>
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </Card>
  );
}
