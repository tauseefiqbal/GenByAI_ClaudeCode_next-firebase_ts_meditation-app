"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { loginSchema, type LoginInput } from "@/lib/validations";
import { login, loginWithGoogle } from "@/services/auth.service";
import { GoogleButton } from "./google-button";
import { useAuthAction } from "./use-auth-action";

export function LoginForm({ next }: { next: string }) {
  const { run, error, busy } = useAuthAction(next);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  return (
    <>
      <GoogleButton disabled={busy} onClick={() => void run(loginWithGoogle)} />
      <form
        noValidate
        onSubmit={handleSubmit((values) => run(() => login(values)))}
        className="space-y-5"
      >
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input type="email" autoComplete="email" {...p} {...register("email")} />}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(p) => (
            <Input
              type="password"
              autoComplete="current-password"
              {...p}
              {...register("password")}
            />
          )}
        </Field>
        <p className="text-right text-sm">
          <Link
            href="/forgot-password"
            className="rounded-sm font-semibold underline underline-offset-4"
          >
            Forgot your password?
          </Link>
        </p>
        {error && (
          <p role="alert" className="font-medium text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </>
  );
}
