"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dialog as Sheet } from "radix-ui";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  BookOpen,
  Heart,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/overlays";
import { useAuth } from "@/contexts/auth-context";
import { usePlayer } from "@/hooks/use-player";
import { cn } from "@/lib/utils";
import { logout } from "@/services/auth.service";
import { Logo } from "./logo";
import { ACCOUNT_NAV, MAIN_NAV } from "./nav-links";

const ICONS = [LayoutDashboard, Heart, ListChecks, History, BookOpen, Settings];

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Switch between light and dark theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun className="dark:hidden" />
      <Moon className="hidden dark:block" />
    </Button>
  );
}

export function useLogout() {
  const router = useRouter();
  return async () => {
    try {
      usePlayer.getState().stop();
      await logout();
      router.push("/");
      router.refresh();
      toast.success("You're signed out. See you soon.");
    } catch {
      toast.error("We couldn't sign you out. Check your connection and try again.");
    }
  };
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { status, user } = useAuth();
  const signOut = useLogout();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="container-page flex h-18 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {MAIN_NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-muted",
                isActive(href) && "bg-sage text-sage-foreground hover:bg-sage",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {status === "loading" && (
            <div aria-hidden className="size-11 animate-pulse rounded-full bg-muted" />
          )}
          {status === "signed-out" && (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden h-11 sm:inline-flex">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm" className="hidden h-11 sm:inline-flex">
                <Link href="/register">Create account</Link>
              </Button>
            </>
          )}
          {status === "signed-in" && user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" aria-label="Open account menu">
                  {user.name ? (
                    <span className="font-bold">{user.name[0]?.toUpperCase()}</span>
                  ) : (
                    <UserRound />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <p className="truncate px-3 pt-2 pb-1.5 text-sm text-muted-foreground">
                  {user.email}
                </p>
                {ACCOUNT_NAV.map(({ href, label }, i) => {
                  const Icon = ICONS[i] ?? UserRound;
                  return (
                    <DropdownMenuItem key={href} asChild>
                      <Link href={href}>
                        <Icon aria-hidden />
                        {label}
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
                {user.isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin/dashboard">
                      <Shield aria-hidden />
                      Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut aria-hidden />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Sheet.Root open={open} onOpenChange={setOpen}>
            <Sheet.Trigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </Sheet.Trigger>
            <Sheet.Portal>
              <Sheet.Overlay className="fixed inset-0 z-50 bg-[#16201b]/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
              <Sheet.Content
                aria-describedby={undefined}
                className="fixed inset-y-0 right-0 z-50 flex w-[min(20rem,88vw)] flex-col bg-card p-6 data-[state=open]:animate-in data-[state=open]:slide-in-from-right"
              >
                <div className="flex items-center justify-between">
                  <Sheet.Title className="heading-display text-xl">Menu</Sheet.Title>
                  <Sheet.Close asChild>
                    <Button variant="ghost" size="icon" aria-label="Close menu">
                      <X />
                    </Button>
                  </Sheet.Close>
                </div>
                <nav aria-label="Mobile" className="mt-6 flex flex-col gap-1">
                  {MAIN_NAV.map(({ href, label }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(href) ? "page" : undefined}
                      className={cn(
                        "rounded-2xl px-4 py-3 text-lg font-medium hover:bg-muted",
                        isActive(href) && "bg-sage text-sage-foreground",
                      )}
                    >
                      {label}
                    </Link>
                  ))}
                </nav>
                {status === "signed-out" && (
                  <div className="mt-auto grid gap-3">
                    <Button asChild onClick={() => setOpen(false)}>
                      <Link href="/register">Create account</Link>
                    </Button>
                    <Button asChild variant="outline" onClick={() => setOpen(false)}>
                      <Link href="/login">Sign in</Link>
                    </Button>
                  </div>
                )}
              </Sheet.Content>
            </Sheet.Portal>
          </Sheet.Root>
        </div>
      </div>
    </header>
  );
}
