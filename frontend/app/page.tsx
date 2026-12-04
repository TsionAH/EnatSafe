import { ShieldCheck } from "lucide-react";
import { PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-16">
      <p
        role="note"
        className="rounded-md border border-amber-700 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950"
      >
        {PROTOTYPE_DISCLOSURE}
      </p>
      <header className="flex items-start gap-4">
        <ShieldCheck aria-hidden="true" className="mt-1 size-10 shrink-0 text-teal-800" />
        <div>
          <p className="text-sm font-medium tracking-wide text-teal-800">
            Powered by Derash AI
          </p>
          <h1 className="mt-1 text-4xl font-semibold tracking-tight text-stone-950">
            EnatSafe
          </h1>
          <p className="mt-3 text-lg text-stone-700">
            Your voice. Your safety. Your connection.
          </p>
        </div>
      </header>
      <section aria-labelledby="foundation-heading" className="space-y-3 text-stone-800">
        <h2 id="foundation-heading" className="text-xl font-semibold text-stone-950">
          Project foundation
        </h2>
        <p className="leading-7">
          This page identifies the EnatSafe hackathon prototype. Derash is the
          name of the assistant. No assistant, emergency workflow, microphone,
          or location feature is active in this foundation.
        </p>
        <p className="leading-7">
          Calls, messages, and service referrals are not implemented. Nothing
          on this page contacts emergency services or another person.
        </p>
      </section>
    </main>
  );
}
