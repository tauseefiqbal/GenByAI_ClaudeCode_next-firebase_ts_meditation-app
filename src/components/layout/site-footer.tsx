import Link from "next/link";
import { SITE } from "@/lib/constants";
import { Logo } from "./logo";
import { MAIN_NAV } from "./nav-links";

const GROUPS = [
  { title: "Practice", links: MAIN_NAV },
  {
    title: "Your space",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/journal", label: "Journal" },
      { href: "/favorites", label: "Favorites" },
    ],
  },
  {
    title: "Stillgrove",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-muted/60">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Free meditation, breathing and rest. No subscription, no ads.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-bold">{group.title}</h2>
              <ul className="mt-3 space-y-1">
                {group.links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-block rounded-sm py-1 text-sm text-muted-foreground hover:text-foreground hover:underline"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="container-page border-t py-6 text-sm text-muted-foreground">
        <p>
          {SITE.name} supports everyday wellbeing. It isn&apos;t medical care, and it doesn&apos;t
          replace advice from a health professional.
        </p>
        <p className="mt-2">
          Sessions, guides and artwork here are original demonstration content.
        </p>
      </div>
    </footer>
  );
}
