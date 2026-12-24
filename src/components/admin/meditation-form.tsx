"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { saveMeditation } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { ChoicePills, Field, Input, Select, Switch, Textarea } from "@/components/ui/form";
import { DIFFICULTIES, KINDS } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { parseTags } from "@/lib/utils/journal";
import { formatTranscript, parseTranscript } from "@/lib/utils/transcript";
import { publishableMeditationSchema, type MeditationInput } from "@/lib/validations";
import { readAudioDuration } from "@/services/media.service";
import type { AudioMode, Meditation } from "@/types";
import { UploadField } from "./upload-field";
import { useAdminSave } from "./use-admin-form";

type Option = { id: string; name: string };

export function MeditationForm({
  id,
  meditation: m,
  categories,
  instructors,
}: {
  id: string;
  meditation: Meditation | null;
  categories: Option[];
  instructors: Option[];
}) {
  const isNew = m === null;
  const form = useForm<MeditationInput>({
    resolver: zodResolver(publishableMeditationSchema),
    defaultValues: {
      title: m?.title ?? "",
      slug: m?.slug ?? "",
      shortDescription: m?.shortDescription ?? "",
      description: m?.description ?? "",
      kind: m?.kind ?? "guided",
      audioMode: m?.audioMode ?? "track",
      duration: m?.duration ?? 600,
      categoryId: m?.categoryId ?? categories[0]?.id ?? "",
      instructorId: m?.instructorId ?? instructors[0]?.id ?? "",
      difficulty: m?.difficulty ?? "beginner",
      recommendedFor: m?.recommendedFor ?? "",
      benefits: m?.benefits ?? [],
      tags: m?.tags ?? [],
      transcript: m?.transcript ?? [],
      thumbnailURL: m?.thumbnailURL ?? "",
      audioURL: m?.audioURL ?? "",
      isFeatured: m?.isFeatured ?? false,
      isPublished: m?.isPublished ?? false,
    },
  });
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, dirtyFields },
  } = form;
  const [transcript, setTranscript] = useState(() => formatTranscript(m?.transcript ?? []));
  const audioMode = useWatch({ control, name: "audioMode" });
  const save = useAdminSave(setError, "/admin/meditations");
  const titleField = register("title");
  const folder = `meditations/${id}`;

  return (
    <form
      noValidate
      className="mt-8 space-y-6"
      onSubmit={(e) => {
        const parsed = parseTranscript(transcript);
        if (parsed.badLine) {
          e.preventDefault();
          setError(
            "transcript",
            { message: `Line ${parsed.badLine} needs a time first, such as 1:05 Breathe out.` },
            { shouldFocus: true },
          );
          return;
        }
        clearErrors("transcript");
        setValue("transcript", parsed.cues);
        void handleSubmit((value) => save(() => saveMeditation({ id, isNew, value })))(e);
      }}
    >
      <Card className="grid gap-5 sm:grid-cols-2">
        <Field label="Title" error={errors.title?.message}>
          {(p) => (
            <Input
              {...p}
              {...titleField}
              onChange={(e) => {
                void titleField.onChange(e);
                if (isNew && !dirtyFields.slug) setValue("slug", slugify(e.target.value));
              }}
            />
          )}
        </Field>
        <Field label="Slug" hint="The last part of the page address." error={errors.slug?.message}>
          {(p) => <Input {...p} {...register("slug")} />}
        </Field>
        <Field
          label="Short description"
          className="sm:col-span-2"
          error={errors.shortDescription?.message}
        >
          {(p) => <Input {...p} {...register("shortDescription")} />}
        </Field>
        <Field label="Description" className="sm:col-span-2" error={errors.description?.message}>
          {(p) => <Textarea {...p} {...register("description")} />}
        </Field>
        <Field label="Type" error={errors.kind?.message}>
          {(p) => (
            <Select {...p} {...register("kind")}>
              {Object.entries(KINDS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Category" error={errors.categoryId?.message}>
          {(p) => (
            <Select {...p} {...register("categoryId")}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Guide" error={errors.instructorId?.message}>
          {(p) => (
            <Select {...p} {...register("instructorId")}>
              {instructors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Level" error={errors.difficulty?.message}>
          {(p) => (
            <Select {...p} {...register("difficulty")}>
              {Object.entries(DIFFICULTIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Recommended for" error={errors.recommendedFor?.message}>
          {(p) => <Input {...p} {...register("recommendedFor")} />}
        </Field>
        <Controller
          control={control}
          name="tags"
          render={({ field }) => (
            <Field label="Tags" hint="Separate tags with commas." error={errors.tags?.message}>
              {(p) => (
                <Input
                  {...p}
                  defaultValue={field.value.join(", ")}
                  onChange={(e) => field.onChange(parseTags(e.target.value))}
                />
              )}
            </Field>
          )}
        />
        <Controller
          control={control}
          name="benefits"
          render={({ field }) => (
            <Field
              label="Benefits"
              hint="One per line."
              className="sm:col-span-2"
              error={errors.benefits?.message}
            >
              {(p) => (
                <Textarea
                  {...p}
                  defaultValue={field.value.join("\n")}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value
                        .split("\n")
                        .map((x) => x.trim())
                        .filter(Boolean),
                    )
                  }
                />
              )}
            </Field>
          )}
        />
      </Card>

      <Card className="grid gap-5 sm:grid-cols-2">
        <h2 className="heading-display text-2xl sm:col-span-2">Media</h2>
        <p className="-mt-3 text-sm text-muted-foreground sm:col-span-2">
          Only upload work you own or have a licence to use.
        </p>
        <Controller
          control={control}
          name="thumbnailURL"
          render={({ field }) => (
            <UploadField
              label="Thumbnail"
              kind="image"
              folder={folder}
              value={field.value}
              onChange={(v) => field.onChange(v)}
              error={errors.thumbnailURL?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="audioURL"
          render={({ field }) => (
            <UploadField
              label="Audio"
              kind="audio"
              folder={folder}
              value={field.value}
              onChange={(v) => field.onChange(v)}
              error={errors.audioURL?.message}
              onFile={async (file) => {
                const seconds = await readAudioDuration(file);
                if (seconds && form.getValues("audioMode") === "track")
                  setValue("duration", seconds, { shouldDirty: true });
              }}
            />
          )}
        />
        <Controller
          control={control}
          name="audioMode"
          render={({ field }) => (
            <ChoicePills<AudioMode>
              legend="How the audio plays"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: "track", label: "Full recording" },
                { value: "loop", label: "Background loop" },
              ]}
            />
          )}
        />
        <Field
          label="Length in seconds"
          hint={
            audioMode === "loop"
              ? "The loop repeats until this length is reached."
              : "Filled in from the audio file."
          }
          error={errors.duration?.message}
        >
          {(p) => (
            <Input
              type="number"
              min={30}
              {...p}
              {...register("duration", { valueAsNumber: true })}
            />
          )}
        </Field>
        <Field
          label="Transcript"
          className="sm:col-span-2"
          error={errors.transcript?.message}
          hint="One line per caption, starting with its time: 1:05 Breathe out slowly. With a background loop, these lines are also read aloud."
        >
          {(p) => (
            <Textarea
              rows={8}
              className="font-mono text-sm"
              {...p}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
          )}
        </Field>
      </Card>

      <Card className="space-y-4">
        {(
          [
            ["isPublished", "Published", "Visible to everyone."],
            ["isFeatured", "Featured", "Shown first in lists and on the home page."],
          ] as const
        ).map(([name, label, note]) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <div className="flex items-center gap-4">
                <Switch id={name} checked={field.value} onCheckedChange={field.onChange} />
                <label htmlFor={name}>
                  <span className="font-semibold">{label}</span>{" "}
                  <span className="block text-sm text-muted-foreground">{note}</span>
                </label>
              </div>
            )}
          />
        ))}
      </Card>
      <div className="flex gap-3">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save meditation"}
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/admin/meditations">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
