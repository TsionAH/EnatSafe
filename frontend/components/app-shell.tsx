"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";

const LINKS = [
  { href: "/", label: "Welcome" },
  { href: "/home", label: "Home" },
  { href: "/assistant", label: "Derash" },
  { href: "/emergency", label: "Emergency demo" },
  { href: "/support", label: "Support" },
  { href: "/contacts", label: "Contacts" },
  { href: "/call-options", label: "Call options" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-full focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-lavender bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 md:px-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-purple">ENATSAFE</p>
            <p className="text-sm text-navy">Powered by Derash AI</p>
          </div>
          <nav aria-label="Primary" className="flex flex-wrap gap-2">
            {LINKS.map((link) => {
              const current = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={current ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                    current ? "bg-navy text-white" : "bg-lavender text-navy hover:bg-purple/15"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-4 md:px-6">
        <p
          role="note"
          className="rounded-2xl border border-purple/30 bg-lavender px-4 py-3 text-sm leading-6 text-navy"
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
