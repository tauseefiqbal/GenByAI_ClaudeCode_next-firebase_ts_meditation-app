import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "Reset your password",
  "Get a link to reset your Stillgrove password.",
  "/forgot-password",
);

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="heading-display text-3xl">Reset your password</h1>
      <p className="mt-2 mb-7 text-muted-foreground">
        Enter your email and we&apos;ll send you a link to choose a new one.
      </p>
      <ForgotPasswordForm />
      <p className="mt-7 text-center text-sm">
        <Link href="/login" className="font-semibold underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
