"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { loginWithGoogle, register as createAccount } from "@/services/auth.service";
import { GoogleButton } from "./google-button";
import { useAuthAction } from "./use-auth-action";

export function RegisterForm({ next }: { next: string }) {
  const { run, error, busy } = useAuthAction(next);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });
  return (
    <>
      <GoogleButton disabled={busy} onClick={() => void run(loginWithGoogle)} />
      <form
        noValidate
        onSubmit={handleSubmit((values) => run(() => createAccount(values)))}
        className="space-y-5"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" error={errors.firstName?.message}>
            {(p) => <Input autoComplete="given-name" {...p} {...register("firstName")} />}
          </Field>
          <Field label="Last name" error={errors.lastName?.message}>
            {(p) => <Input autoComplete="family-name" {...p} {...register("lastName")} />}
          </Field>
        </div>
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input type="email" autoComplete="email" {...p} {...register("email")} />}
        </Field>
        <Field
          label="Password"
          hint="At least 8 characters, with a letter and a number."
          error={errors.password?.message}
        >
          {(p) => (
            <Input type="password" autoComplete="new-password" {...p} {...register("password")} />
          )}
        </Field>
        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          {(p) => (
            <Input
              type="password"
              autoComplete="new-password"
              {...p}
              {...register("confirmPassword")}
            />
          )}
        </Field>
        <div>
          <div className="flex items-start gap-3">
            <Controller
              name="acceptTerms"
              control={control}
              render={({ field }) => (
                <Checkbox
                  id="acceptTerms"
                  ref={field.ref}
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                  onBlur={field.onBlur}
                  aria-invalid={Boolean(errors.acceptTerms)}
                  aria-describedby={errors.acceptTerms ? "terms-error" : undefined}
                />
              )}
            />
            <label htmlFor="acceptTerms" className="text-sm leading-6">
              I accept the{" "}
              <Link href="/terms" className="font-semibold underline underline-offset-4">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold underline underline-offset-4">
                privacy policy
              </Link>
              .
            </label>
          </div>
          {errors.acceptTerms && (
            <p
              id="terms-error"
              role="alert"
              className="mt-1.5 text-sm font-medium text-destructive"
            >
              {errors.acceptTerms.message}
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className="font-medium text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Creating your account…" : "Create account"}
        </Button>
      </form>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Continuing with Google also means you accept the terms and privacy policy.
      </p>
    </>
  );
}
