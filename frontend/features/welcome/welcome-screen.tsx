"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import {
  getDemoRegistrationSnapshot,
  subscribeDemoRegistration,
} from "@/lib/onboarding";
import { PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";

export function WelcomeScreen() {
  const router = useRouter();
  const session = useSyncExternalStore(
    subscribeDemoRegistration,
    getDemoRegistrationSnapshot,
    () => null,
  );

  useEffect(() => {
    if (session) {
      router.replace("/home");
    }
  }, [session, router]);

  if (session) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center px-4">
        <p role="status" className="rounded-2xl bg-white px-4 py-3 text-sm text-forest">
          Going to home…
        </p>
      </div>
    );
  }

  return (
    <div className="relative isolate min-h-[100dvh] w-full overflow-x-hidden bg-cream">
      <Image
        src="/welcome-hero.jpg"
        alt="Woman in traditional Ethiopian dress smiling outdoors"
        fill
        priority
        className="object-cover object-[center_15%] sm:object-[center_20%]"
        sizes="100vw"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-cream from-25% via-cream/75 via-45% to-transparent to-70%"
      />

      {/* Centered landing column — mobile and desktop */}
      <div className="relative z-10 flex min-h-[100dvh] w-full items-end justify-center">
        <div className="flex w-full max-w-md flex-col items-center px-6 pb-8 pt-24 text-center text-forest sm:pb-10 md:max-w-lg">
          <div className="mb-5 flex items-center justify-center gap-3">
            <span
              aria-hidden
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-semibold tracking-wide text-cream"
            >
              ES
            </span>
            <span aria-hidden className="h-8 w-px bg-forest/30" />
            <p className="font-display text-2xl font-semibold tracking-[0.04em] sm:text-3xl">
              ENATSAFE
            </p>
          </div>

          <h1 className="font-display text-[2.35rem] font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Your voice matters.
          </h1>

          <p className="mt-3 max-w-sm text-base leading-7 text-forest/85 sm:text-lg">
            A safe space to be heard, supported and empowered.
          </p>

          <p className="mt-2 max-w-sm text-sm leading-6 text-forest/70">
            Your voice. Your safety. Your connection.
          </p>
          <p className="mt-1 text-xs font-semibold tracking-[0.16em] text-forest/60">
            DERASH AI
          </p>

          <div className="mt-7 flex w-full max-w-sm flex-col items-stretch gap-3">
            <button
              type="button"
              onClick={() => router.push("/register")}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-cream transition hover:bg-forest-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              Get Started
              <span aria-hidden>→</span>
            </button>
            <button
              type="button"
              onClick={() => router.push("/register")}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-forest bg-white/70 px-5 text-sm font-semibold text-forest backdrop-blur-sm transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              Sign In
            </button>
          </div>

          <p className="mt-6 text-sm text-forest/75" aria-label="Language options">
            <span>English</span>
            <span className="mx-2 text-forest/40" aria-hidden>
              |
            </span>
            <span>አማርኛ</span>
            <span className="mx-2 text-forest/40" aria-hidden>
              |
            </span>
            <span>Afaan Oromo</span>
          </p>

          <p className="mt-3 max-w-sm text-[11px] leading-4 text-forest/55">
            {PROTOTYPE_DISCLOSURE}
          </p>
        </div>
      </div>
    </div>
  );
}
