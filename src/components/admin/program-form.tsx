"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { saveProgram } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/form";
import { DIFFICULTIES } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { programSchema, type ProgramInput } from "@/lib/validations";
import type { Program, ProgramDay } from "@/types";
import { UploadField } from "./upload-field";
import { useAdminSave } from "./use-admin-form";

type Named = { id: string; title: string };

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** An ordered list of activities, reordered with buttons so it works by keyboard and touch. */
function ActivityPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Named[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const names = new Map(options.map((o) => [o.id, o.title]));
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <ol className="mt-2 space-y-1.5">
        {value.map((id, i) => {
          const name = names.get(id) ?? "Deleted item";
          return (
            <li key={id} className="flex items-center gap-1 rounded-xl bg-muted pl-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{name}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Move ${name} up`}
                disabled={i === 0}
                onClick={() => onChange(move(value, i, i - 1))}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Move ${name} down`}
                disabled={i === value.length - 1}
                onClick={() => onChange(move(value, i, i + 1))}
              >
                <ArrowDown />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${name}`}
                onClick={() => onChange(value.filter((x) => x !== id))}
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ol>
      {value.length < 5 && (
        <Select
          aria-label={`Add to ${label.toLowerCase()}`}
          className="mt-2"
          value=""
          onChange={(e) => e.target.value && onChange([...value, e.target.value])}
        >
          <option value="">Add…</option>
          {options
            .filter((o) => !value.includes(o.id))
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
        </Select>
      )}
    </div>
  );
}

export function ProgramForm({
  id,
  program: p,
  days,
  categories,
  meditations,
  exercises,
}: {
  id: string;
  program: Program | null;
  days: ProgramDay[];
  categories: { id: string; name: string }[];
  meditations: Named[];
  exercises: Named[];
}) {
  const isNew = p === null;
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<ProgramInput>({
    resolver: zodResolver(programSchema),
    defaultValues: {
      title: p?.title ?? "",
      slug: p?.slug ?? "",
      description: p?.description ?? "",
      thumbnailURL: p?.thumbnailURL ?? "",
      difficulty: p?.difficulty ?? "beginner",
      categoryId: p?.categoryId ?? categories[0]?.id ?? "",
      isPublished: p?.isPublished ?? false,
      days: days.length
        ? days.map(({ title, description, meditationIds, exerciseIds }) => ({
            title,
            description,
            meditationIds,
            exerciseIds,
          }))
        : [{ title: "", description: "", meditationIds: [], exerciseIds: [] }],
    },
  });
  const list = useFieldArray({ control, name: "days" });
  const save = useAdminSave(setError, "/admin/programs");
  const titleField = register("title");
  const daysError = errors.days?.message ?? errors.days?.root?.message;
  return (
    <form
      noValidate
      className="mt-8 space-y-6"
      onSubmit={handleSubmit((value) => save(() => saveProgram({ id, isNew, value })))}
    >
      <Card className="grid gap-5 sm:grid-cols-2">
        <Field label="Title" error={errors.title?.message}>
          {(f) => (
            <Input
              {...f}
              {...titleField}
              onChange={(e) => {
                void titleField.onChange(e);
                if (isNew && !dirtyFields.slug) setValue("slug", slugify(e.target.value));
              }}
            />
          )}
        </Field>
        <Field label="Slug" error={errors.slug?.message}>
          {(f) => <Input {...f} {...register("slug")} />}
        </Field>
        <Field label="Description" className="sm:col-span-2" error={errors.description?.message}>
          {(f) => <Textarea {...f} {...register("description")} />}
        </Field>
        <Field label="Category" error={errors.categoryId?.message}>
          {(f) => (
            <Select {...f} {...register("categoryId")}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Level" error={errors.difficulty?.message}>
          {(f) => (
            <Select {...f} {...register("difficulty")}>
              {Object.entries(DIFFICULTIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="sm:col-span-2">
          <Controller
            control={control}
            name="thumbnailURL"
            render={({ field }) => (
              <UploadField
                label="Thumbnail"
                kind="image"
                folder="library/images"
                value={field.value}
                onChange={(v) => field.onChange(v)}
                error={errors.thumbnailURL?.message}
              />
            )}
          />
        </div>
      </Card>

      <h2 className="heading-display text-2xl">Days</h2>
      {daysError && (
        <p role="alert" className="font-medium text-destructive">
          {daysError}
        </p>
      )}
      <ol className="space-y-4">
        {list.fields.map((day, i) => (
          <li key={day.id}>
            <Card className="grid gap-5 sm:grid-cols-2">
              <div className="flex items-center justify-between sm:col-span-2">
                <h3 className="font-bold">Day {i + 1}</h3>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move day ${i + 1} up`}
                    disabled={i === 0}
                    onClick={() => list.move(i, i - 1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move day ${i + 1} down`}
                    disabled={i === list.fields.length - 1}
                    onClick={() => list.move(i, i + 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove day ${i + 1}`}
                    disabled={list.fields.length === 1}
                    onClick={() => list.remove(i)}
                  >
                    <X />
                  </Button>
                </div>
              </div>
              <Field label="Day title" error={errors.days?.[i]?.title?.message}>
                {(f) => <Input {...f} {...register(`days.${i}.title`)} />}
              </Field>
              <Field label="Day description" error={errors.days?.[i]?.description?.message}>
                {(f) => <Input {...f} {...register(`days.${i}.description`)} />}
              </Field>
              <Controller
                control={control}
                name={`days.${i}.meditationIds`}
                render={({ field }) => (
                  <ActivityPicker
                    label="Meditations"
                    options={meditations}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              <Controller
                control={control}
                name={`days.${i}.exerciseIds`}
                render={({ field }) => (
                  <ActivityPicker
                    label="Exercises"
                    options={exercises}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </Card>
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        disabled={list.fields.length >= 60}
        onClick={() =>
          list.append({ title: "", description: "", meditationIds: [], exerciseIds: [] })
        }
      >
        <Plus /> Add day
      </Button>

      <Card>
        <Controller
          control={control}
          name="isPublished"
          render={({ field }) => (
            <div className="flex items-center gap-4">
              <Switch id="isPublished" checked={field.value} onCheckedChange={field.onChange} />
              <label htmlFor="isPublished">
                <span className="font-semibold">Published</span>
                <span className="block text-sm text-muted-foreground">Visible to everyone.</span>
              </label>
            </div>
          )}
        />
      </Card>
      <div className="flex gap-3">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save program"}
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/admin/programs">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
