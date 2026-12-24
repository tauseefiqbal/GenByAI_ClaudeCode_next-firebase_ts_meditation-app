import Link from "next/link";
import { SITE } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <circle cx="16" cy="16" r="16" fill="var(--sage)" />
      <path d="M16 25V13" stroke="var(--sage-foreground)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 18c-5.5 0-8-3-8-7.5 5 0 8 2.5 8 7.5Z" fill="var(--sage-strong)" />
      <path d="M16 15.5c0-5 2.5-8.5 7.5-9.5.6 5.800-2 9.5-7.5 9.5Z" fill="var(--sage-foreground)" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-full">
      <LogoMark />
      <span className="font-serif text-xl font-semibold tracking-tight">{SITE.name}</span>
    </Link>
  );
}
