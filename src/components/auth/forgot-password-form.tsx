"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { forgotPasswordSchema } from "@/lib/validations";
import { authErrorMessage, requestPasswordReset } from "@/services/auth.service";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  if (sentTo)
    return (
      <div role="status">
        <p>
          If <strong className="break-all">{sentTo}</strong> has an account, a reset link is on its
          way. It can take a few minutes, so check your spam folder too.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async ({ email }) => {
        try {
          await requestPasswordReset(email);
          setSentTo(email);
        } catch (error) {
          setError("root", { message: authErrorMessage(error) ?? undefined });
        }
      })}
    >
      <Field label="Email" error={errors.email?.message}>
        {(p) => <Input type="email" autoComplete="email" {...p} {...register("email")} />}
      </Field>
      {errors.root && (
        <p role="alert" className="font-medium text-destructive">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
