"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { saveCategory } from "@/actions/admin";
import { Artwork } from "@/components/meditation/meditation-card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/display";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlays";
import { slugify } from "@/lib/utils";
import { categorySchema, type CategoryInput } from "@/lib/validations";
import type { Category } from "@/types";
import { DeleteButton } from "./actions";
import { UploadField } from "./upload-field";

function CategoryForm({
  category,
  nextOrder,
  onSaved,
}: {
  category: Category | null;
  nextOrder: number;
  onSaved: () => void;
}) {
  const isNew = category === null;
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      description: category?.description ?? "",
      imageURL: category?.imageURL ?? "",
      displayOrder: category?.displayOrder ?? nextOrder,
    },
  });
  const nameField = register("name");
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async (value) => {
        const result = await saveCategory({ id: category?.id ?? value.slug, isNew, value }).catch(
          () => null,
        );
        if (result?.ok) {
          toast.success("Category saved.");
          onSaved();
        } else
          setError("root", {
            message: result?.error ?? "We couldn't reach the server. Try again.",
          });
      })}
    >
      <Field label="Name" error={errors.name?.message}>
        {(p) => (
          <Input
            {...p}
            {...nameField}
            onChange={(e) => {
              void nameField.onChange(e);
              if (isNew && !dirtyFields.slug) setValue("slug", slugify(e.target.value));
            }}
          />
        )}
      </Field>
      <Field label="Slug" error={errors.slug?.message}>
        {(p) => <Input {...p} {...register("slug")} />}
      </Field>
      <Field label="Description" error={errors.description?.message}>
        {(p) => <Textarea {...p} {...register("description")} />}
      </Field>
      <Field
        label="Display order"
        hint="Lower numbers come first."
        error={errors.displayOrder?.message}
      >
        {(p) => (
          <Input type="number" {...p} {...register("displayOrder", { valueAsNumber: true })} />
        )}
      </Field>
      <Controller
        control={control}
        name="imageURL"
        render={({ field }) => (
          <UploadField
            label="Image"
            kind="image"
            folder="library/images"
            value={field.value}
            onChange={(v) => field.onChange(v)}
            error={errors.imageURL?.message}
          />
        )}
      />
      {errors.root && (
        <p role="alert" className="font-medium text-destructive">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save category"}
      </Button>
    </form>
  );
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  return (
    <>
      <PageHeader
        title="Categories"
        action={
          <Button onClick={() => setEditing("new")}>
            <Plus /> New category
          </Button>
        }
      />
      <ul className="mt-8 divide-y rounded-3xl border bg-card px-5">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-4 py-4">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-sage">
              <Artwork src={c.imageURL} sizes="56px" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name}</p>
              <p className="truncate text-sm text-muted-foreground">{c.description}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${c.name}`}
              onClick={() => setEditing(c)}
            >
              <Pencil />
            </Button>
            <DeleteButton kind="category" id={c.id} title={c.name} />
          </li>
        ))}
      </ul>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === "new" ? "New category" : "Edit category"}
      >
        {editing && (
          <CategoryForm
            category={editing === "new" ? null : editing}
            nextOrder={categories.length + 1}
            onSaved={() => {
              setEditing(null);
              router.refresh();
            }}
          />
        )}
      </Dialog>
    </>
  );
}
