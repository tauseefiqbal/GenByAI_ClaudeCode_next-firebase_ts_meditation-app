import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-3xl border bg-card p-6 shadow-soft", className)} {...props} />;
}

const tones = {
  sage: "bg-sage text-sage-foreground",
  lavender: "bg-lavender text-lavender-foreground",
  sand: "bg-sand text-foreground",
  outline: "border border-input/60 text-muted-foreground",
};

export function Badge({
  className,
  tone = "sage",
  ...props
}: ComponentProps<"span"> & { tone?: keyof typeof tones }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-2xl bg-muted", className)} />;
}

export function ProgressBar({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  const v = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 overflow-hidden rounded-full bg-foreground/12", className)}
    >
      <div
        className="h-full rounded-full bg-sage-strong transition-[width] duration-500"
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-3xl border border-dashed border-input/50 px-6 py-14 text-center",
        className,
      )}
    >
      <span className="grid size-14 place-items-center rounded-full bg-sage text-sage-foreground">
        <Icon aria-hidden className="size-6" />
      </span>
      <h2 className="heading-display mt-5 text-xl">{title}</h2>
      {children && <p className="mt-2 max-w-md text-muted-foreground">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-2xl">
        <h1 className="heading-display text-4xl sm:text-5xl">{title}</h1>
        {children && <p className="mt-4 text-lg text-muted-foreground">{children}</p>}
      </div>
      {action}
    </header>
  );
}
