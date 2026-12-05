"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui";

/** Placeholder route kept for bookmarks; verification is skipped in the demo. */
export function VerifyScreen() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/home");
  }, [router]);

  return (
    <section className="mx-auto max-w-lg space-y-5 rounded-3xl border border-lavender bg-white p-6">
      <h1 className="text-3xl font-semibold text-navy">ማረጋገጫ ተዘለለ</h1>
      <p className="text-sm leading-6 text-ink">
        እውነተኛ የመታወቂያ ማረጋገጫ በዚህ ማሳያ አልተገናኘም። ወደ ደራሽ ቤት በመሄድ ላይ ነዎት።
      </p>
      <p className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
        Verification skipped for the hackathon demo.
      </p>
      <Button type="button" onClick={() => router.push("/home")}>
        ወደ ደራሽ ቤት / Continue to Derash Home
      </Button>
    </section>
  );
}
