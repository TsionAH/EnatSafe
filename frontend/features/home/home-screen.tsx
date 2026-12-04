"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const ENTRIES = [
  {
    href: "/assistant",
    title: "Derash AI",
    detail: "Type an approved phrase. Voice input is off.",
  },
  {
    href: "/support",
    title: "Support directory",
    detail: "Categories only. No verified organization is listed.",
  },
  {
    href: "/contacts",
    title: "Trusted contacts",
    detail: "Fictional labels for the demonstration. Nothing is sent.",
  },
];

export function HomeScreen() {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Hello</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          This is the EnatSafe home screen. Choose a demonstration. Nothing on
          this page places a call or sends a message.
        </p>
      </div>
      <ul className="grid gap-3 text-sm text-navy md:grid-cols-3">
        <li className="rounded-2xl bg-white px-4 py-3">Voice input is off</li>
        <li className="rounded-2xl bg-white px-4 py-3">
          Connection: {online === null ? "Checking" : online ? "Online" : "Offline"}
        </li>
        <li className="rounded-2xl bg-white px-4 py-3">Location: not requested</li>
      </ul>
      {online === false ? (
        <p className="rounded-2xl bg-lavender px-4 py-3 text-sm leading-6 text-navy">
          This browser reports no network. You can continue the on-screen
          demonstration. Nothing is delivered to anyone else.
        </p>
      ) : null}
      <Link
        href="/emergency"
        className="block rounded-3xl border-2 border-navy bg-white p-5 hover:bg-lavender focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
      >
        <h2 className="text-lg font-semibold text-navy">Emergency help</h2>
        <p className="mt-2 text-sm leading-6 text-ink">
          Opens a simulation overview first. It does not create a demo alert by itself.
        </p>
      </Link>
      <div className="grid gap-4 md:grid-cols-3">
        {ENTRIES.map((entry) => (
          <Link
            key={entry.href}
            href={entry.href}
            className="rounded-3xl border border-lavender bg-white p-5 hover:border-purple focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          >
            <h2 className="text-lg font-semibold text-navy">{entry.title}</h2>
            <p className="mt-2 text-sm leading-6 text-ink">{entry.detail}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
