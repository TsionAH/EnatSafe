"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";

const LINKS = [
  { href: "/home", label: "Home" },
  { href: "/emergency", label: "SOS" },
  { href: "/contacts", label: "Contacts" },
  { href: "/location", label: "Location" },
  { href: "/support", label: "Support" },
  { href: "/recording", label: "Derash" },
  { href: "/assistant", label: "Assistant" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideChrome = pathname === "/" || pathname === "/register" || pathname === "/verify";

  if (hideChrome) {
    const fullBleedLanding = pathname === "/";
    return (
      <div className="min-h-screen bg-cream text-ink">
        <main
          id="main"
          className={
            fullBleedLanding
              ? "min-h-screen"
              : "mx-auto max-w-5xl px-4 py-6 md:px-6"
          }
        >
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-full focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-sand bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 md:px-6">
          <div>
            <p className="font-display text-lg font-semibold tracking-tight text-forest">
              ENATSAFE
            </p>
            <p className="text-xs text-ink/70">DERASH AI · Your voice. Your safety. Your connection.</p>
          </div>
          <Link
            href="/emergency"
            className="inline-flex min-h-10 items-center rounded-full bg-sos px-4 text-sm font-semibold text-white"
          >
            SOS
          </Link>
        </div>
        <nav
          aria-label="Primary"
          className="mx-auto flex max-w-5xl flex-wrap gap-2 px-4 pb-4 md:px-6"
        >
          {LINKS.map((link) => {
            const current = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                  current
                    ? "bg-forest text-white"
                    : "bg-sand text-forest hover:bg-forest/10"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-4 md:px-6">
        <p
          role="note"
          className="rounded-2xl border border-sand bg-white px-4 py-3 text-sm leading-6 text-ink"
        >
          {PROTOTYPE_DISCLOSURE}
        </p>
      </div>
      <main id="main" className="mx-auto max-w-5xl px-4 pb-16 md:px-6">
        {children}
      </main>
    </div>
  );
}
