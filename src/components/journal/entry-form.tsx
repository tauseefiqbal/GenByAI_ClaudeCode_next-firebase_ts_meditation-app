"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ChoicePills, Field, Input, Textarea } from "@/components/ui/form";
import { JOURNAL_PROMPTS, MOODS } from "@/lib/constants";
import { parseTags } from "@/lib/utils/journal";
import { journalSchema, type JournalInput } from "@/lib/validations";
import { createEntry, updateEntry } from "@/services/journal.service";
import type { JournalEntry, Mood } from "@/types";

export function EntryForm({
  uid,
  entry,
  prompt,
  onSaved,
}: {
  uid: string;
  entry?: JournalEntry;
  prompt?: string;
  onSaved: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<JournalInput>({
    resolver: zodResolver(journalSchema),
    defaultValues: entry
      ? { title: entry.title, content: entry.content, mood: entry.mood, tags: entry.tags }
      : { title: prompt ?? "", content: "", mood: "neutral", tags: [] },
  });
  async function onSubmit(values: JournalInput) {
    try {
      if (entry) await updateEntry(uid, entry.id, values);
      else await createEntry(uid, values);
      toast.success(entry ? "Entry updated." : "Entry saved.");
      onSaved();
    } catch {
      toast.error("Your entry wasn't saved. It's still here, so try again in a moment.");
    }
  }
  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {!entry && !prompt && (
        <div>
          <p className="mb-2 text-sm font-semibold">Not sure where to start?</p>
          <div className="flex flex-wrap gap-2">
            {JOURNAL_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                className="rounded-full bg-lavender px-3.5 py-2 text-left text-sm text-lavender-foreground hover:underline"
                onClick={() => {
                  setValue("title", p, { shouldValidate: true });
                  setFocus("content");
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}
      <Field label="Title" error={errors.title?.message}>
        {(p) => <Input {...p} {...register("title")} />}
      </Field>
      <Field label="Your entry" error={errors.content?.message}>
        {(p) => <Textarea rows={8} {...p} {...register("content")} />}
      </Field>
      <Controller
        control={control}
        name="mood"
        render={({ field }) => (
          <ChoicePills<Mood>
            legend="Mood"
            value={field.value}
            onChange={field.onChange}
            options={(Object.keys(MOODS) as Mood[]).map((m) => ({
              value: m,
              label: (
                <>
                  <span aria-hidden>{MOODS[m].emoji}</span> {MOODS[m].label}
                </>
              ),
            }))}
          />
        )}
      />
      <Controller
        control={control}
        name="tags"
        render={({ field }) => (
          <Field
            label="Tags"
            hint="Separate tags with commas."
            error={errors.tags?.message ?? errors.tags?.find?.((t) => t?.message)?.message}
          >
            {(p) => (
              <Input
                {...p}
                defaultValue={field.value.join(", ")}
                onBlur={field.onBlur}
                onChange={(e) => field.onChange(parseTags(e.target.value))}
              />
            )}
          </Field>
        )}
      />
      <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
        {isSubmitting ? "Saving…" : "Save entry"}
      </Button>
    </form>
  );
}
