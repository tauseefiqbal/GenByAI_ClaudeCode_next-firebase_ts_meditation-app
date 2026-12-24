"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { sendContactMessage } from "@/actions/contact";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { contactSchema, type ContactInput } from "@/lib/validations";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", subject: "", message: "", website: "" },
  });

  async function onSubmit(values: ContactInput) {
    const result = await sendContactMessage(values).catch(() => ({
      ok: false as const,
      error: "Your message wasn't sent. Check your connection and try again.",
      fieldErrors: undefined,
    }));
    if (result.ok) {
      reset();
      setSent(true);
      return;
    }
    for (const [field, messages] of Object.entries(result.fieldErrors ?? {}))
      if (messages?.[0]) setError(field as keyof ContactInput, { message: messages[0] });
    setError("root", { message: result.error });
  }

  if (sent)
    return (
      <div role="status" className="rounded-3xl bg-sage p-8 text-sage-foreground sm:p-12">
        <MailCheck aria-hidden className="size-8" />
        <h2 className="heading-display mt-4 text-3xl">Thanks, we&apos;ve got your message</h2>
        <p className="mt-3">If it needs a reply, we&apos;ll write to the address you gave.</p>
        <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    );

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" error={errors.name?.message}>
          {(p) => <Input autoComplete="name" {...p} {...register("name")} />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input type="email" autoComplete="email" {...p} {...register("email")} />}
        </Field>
      </div>
      <Field label="Subject" error={errors.subject?.message}>
        {(p) => <Input {...p} {...register("subject")} />}
      </Field>
      <Field label="Message" error={errors.message?.message}>
        {(p) => <Textarea rows={6} {...p} {...register("message")} />}
      </Field>
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>
      {errors.root && (
        <p role="alert" className="font-medium text-destructive">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
