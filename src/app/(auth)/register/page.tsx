import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import { pageMetadata } from "@/lib/metadata";
import { safeNextPath } from "@/lib/utils";
import { getSessionUser } from "@/server/auth";

export const metadata = pageMetadata(
  "Create an account",
  "Create a free Stillgrove account to save favorites and track your practice.",
  "/register",
);

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { next: raw } = await searchParams;
  const next = safeNextPath(typeof raw === "string" ? raw : null);
  if (await getSessionUser()) redirect(next);
  return (
    <>
      <h1 className="heading-display text-3xl">Create your account</h1>
      <p className="mt-2 mb-7 text-muted-foreground">
        Free, with no card needed. Save favorites, keep a journal and see your practice grow.
      </p>
      <RegisterForm next={next} />
      <p className="mt-6 text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </>
  );
}
