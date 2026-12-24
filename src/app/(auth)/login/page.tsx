import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { pageMetadata } from "@/lib/metadata";
import { safeNextPath } from "@/lib/utils";
import { getSessionUser } from "@/server/auth";

export const metadata = pageMetadata("Sign in", "Sign in to Stillgrove.", "/login");

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next: raw } = await searchParams;
  const next = safeNextPath(typeof raw === "string" ? raw : null);
  if (await getSessionUser()) redirect(next);
  return (
    <>
      <h1 className="heading-display text-3xl">Welcome back</h1>
      <p className="mt-2 mb-7 text-muted-foreground">
        {raw ? "Sign in to continue." : "Sign in to pick up where you left off."}
      </p>
      <LoginForm next={next} />
      <p className="mt-7 text-center text-sm">
        New here?{" "}
        <Link
          href={`/register${raw ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}
