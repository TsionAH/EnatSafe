"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui";
import { DerashLiveVoice } from "@/features/home/derash-live-voice";
import { useDemo } from "@/features/demo/demo-provider";
import { routeForIntent } from "@/lib/amharic-intents";
import { getAiHealth, postChat, type AiIntent } from "@/lib/api/ai";
import { shouldOpenResolvePrompt } from "@/lib/assistant-resolve";
import { isDemoEventActive } from "@/lib/emergency";
import {
  getDemoRegistrationSnapshot,
  subscribeDemoRegistration,
} from "@/lib/onboarding";

export function HomeScreen() {
  const router = useRouter();
  const { emergency, sync, dispatch } = useDemo();
  const session = useSyncExternalStore(
    subscribeDemoRegistration,
    getDemoRegistrationSnapshot,
    () => null,
  );
  const displayName = session?.fullName ?? "Guest";
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState("ሰላም! እኔ ደራሽ ነኝ። በምን ልረዳህ እችላለሁ?");
  const [transcript, setTranscript] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [geminiNote, setGeminiNote] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      router.replace("/");
      return;
    }
    void getAiHealth()
      .then((health) => {
        if (health.gemini_live?.available) {
          setGeminiNote(`DERASH AI Live ready (${health.gemini_live.model_id}).`);
        } else {
          setGeminiNote(
            health.gemini_live?.reason ??
              "DERASH AI Live unavailable until GEMINI_API_KEY is set on the backend.",
          );
        }
      })
      .catch(() => {
        setGeminiNote("Could not reach AI health status.");
      });
  }, [router, session]);

  function applyIntent(intent: AiIntent) {
    if (
      intent === "MARK_USER_SAFE" &&
      shouldOpenResolvePrompt({
        intent: "MARK_USER_SAFE",
        emergencyActive: isDemoEventActive(emergency),
        syncStatus: sync.status,
      })
    ) {
      dispatch({ type: "askResolve" });
    }
    const href = routeForIntent(intent);
    if (href) {
      router.push(href);
    }
  }

  async function handleChatText(text: string) {
    const trimmed = text.trim();
    if (!trimmed) {
      setReply("Please enter Amharic or English text.");
      return;
    }
    const response = await postChat(trimmed, history);
    setHistory((current) => [...current.slice(-8), trimmed]);
    setReply(response.reply_am);
    setTranscript(trimmed);
    applyIntent(response.intent);
  }

  return (
    <div className="mx-auto max-w-md space-y-6 pb-8">
      <header className="space-y-2">
        <p className="text-sm text-ink/70">Welcome, {displayName}</p>
        <h1 className="font-display text-3xl font-semibold text-forest">
          Your voice matters.
        </h1>
        <p className="text-sm leading-6 text-ink">
          ENATSAFE · DERASH AI — speak, confirm the transcript, then confirm help
          before any demo report is submitted.
        </p>
        {geminiNote ? <p className="text-xs leading-5 text-ink/70">{geminiNote}</p> : null}
      </header>

      <section className="space-y-3 rounded-3xl border border-sos/20 bg-sos-soft p-5">
        <h2 className="font-display text-lg font-semibold text-sos">Silent SOS</h2>
        <p className="text-sm leading-6 text-ink">
          For situations when you cannot speak or write. Opens the emergency flow
          immediately. GPS loads separately. Submission requires confirmation.
        </p>
        <Button
          type="button"
          variant="sos"
          className="min-h-14 w-full text-base"
          onClick={() => router.push("/emergency")}
        >
          REQUEST HELP NOW
        </Button>
      </section>

      <DerashLiveVoice
        onModelText={(text) => setReply(text)}
        onUserTranscript={(text) => setTranscript(text)}
        onHint={(intent) => applyIntent(intent)}
      />

      <section className="space-y-3 rounded-3xl border border-sand bg-white p-5">
        <p className="text-sm font-medium text-forest">Typed fallback</p>
        <p
          aria-live="polite"
          className="rounded-2xl bg-cream px-4 py-3 text-sm leading-6 text-forest"
        >
          {reply}
        </p>
        {transcript ? (
          <p className="text-xs text-ink/70">Recognized text: {transcript}</p>
        ) : null}
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void handleChatText(draft).then(() => setDraft(""));
          }}
        >
          <label htmlFor="typed-am" className="sr-only">
            Message
          </label>
          <input
            id="typed-am"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="እርዳኝ / አደጋ ላይ ነኝ፣ እርዳኝ"
            className="min-h-11 rounded-full border border-forest/20 px-4 text-sm"
          />
          <Button type="submit">Send</Button>
        </form>
      </section>

      <section className="space-y-3 rounded-3xl border border-sand bg-sand/40 p-5">
        <h2 className="font-display text-lg font-semibold text-forest">
          Record and Report
        </h2>
        <p className="text-sm leading-6 text-ink">
          Optional simulated recording attached only after you confirm submission.
        </p>
        <Button
          type="button"
          className="w-full"
          onClick={() => router.push("/recording")}
        >
          Start Recording
        </Button>
      </section>

      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3">
        {[
          { href: "/contacts", label: "Trusted Contacts" },
          { href: "/location", label: "Location" },
          { href: "/support", label: "Support Services" },
          { href: "/emergency", label: "Emergency status" },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="inline-flex min-h-14 items-center justify-center rounded-2xl border border-sand bg-white px-3 text-center text-sm font-semibold text-forest"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
