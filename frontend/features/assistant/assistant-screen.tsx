"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui";
import { DerashLiveVoice } from "@/features/home/derash-live-voice";
import { useDemo } from "@/features/demo/demo-provider";
import {
  markUserSafeReply,
  shouldOpenResolvePrompt,
} from "@/lib/assistant-resolve";
import { isDemoEventActive } from "@/lib/emergency";
import { APPROVED_PHRASES, matchPhrase, type Intent } from "@/lib/phrases";
import type { AiIntent } from "@/lib/api/ai";
import { routeForIntent } from "@/lib/amharic-intents";

type Message = { id: number; role: "you" | "derash"; text: string };

const SUGGESTIONS = [
  "I need help",
  "Show support services",
  "Show trusted contacts",
  "I am safe",
  "Derash",
];

export function AssistantScreen() {
  const router = useRouter();
  const { emergency, sync, dispatch } = useDemo();
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "derash",
      text: "DERASH AI is ready. Use Live voice above after consent, or type an approved phrase. No emergency event has started.",
    },
  ]);

  function reply(intent: Intent): string {
    switch (intent) {
      case "OPEN_ASSISTANT":
        return "Derash is open. Use Live voice or typed phrases. This did not start an emergency event.";
      case "REQUEST_HELP":
        return "Opening the emergency screen. Start and confirm there. No event is created by this phrase alone.";
      case "SHOW_SUPPORT_DIRECTORY":
        return "Opening the support directory. No organization is contacted.";
      case "SHOW_TRUSTED_CONTACTS":
        return "Opening fictional contact labels. Nothing is sent.";
      case "SHOW_CALL_OPTIONS":
        return "Opening call options. This screen cannot place a call.";
      case "SHARE_LOCATION_PREVIEW":
        return "Opening the location preview. Location stays on this device unless you skip it.";
      case "MARK_USER_SAFE":
        return markUserSafeReply({
          emergencyActive: isDemoEventActive(emergency),
          syncStatus: sync.status,
        });
      case "UNKNOWN":
        return "That phrase is not on the approved list. Repeat one of the phrases below, or use the on-screen controls. No emergency event was started.";
      default:
        return "No emergency event was started.";
    }
  }

  function destination(intent: Intent): string | null {
    switch (intent) {
      case "REQUEST_HELP":
        return "/emergency";
      case "MARK_USER_SAFE":
        return isDemoEventActive(emergency) ? "/emergency" : null;
      case "SHOW_SUPPORT_DIRECTORY":
        return "/support";
      case "SHOW_TRUSTED_CONTACTS":
        return "/contacts";
      case "SHOW_CALL_OPTIONS":
        return "/call-options";
      case "SHARE_LOCATION_PREVIEW":
        return "/location";
      default:
        return null;
    }
  }

  function applyLiveHint(intent: AiIntent) {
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

  function submit(raw: string) {
    const text = raw.trim();
    const match = matchPhrase(text);
    const response =
      text.length === 0
        ? "Type an approved phrase, or use Live voice above after consent."
        : reply(match.intent);
    setMessages((current) => [
      ...current,
      { id: current.length + 1, role: "you", text: text.length === 0 ? "(empty)" : text },
      { id: current.length + 2, role: "derash", text: response },
    ]);
    setDraft("");
    if (text.length === 0) {
      return;
    }
    if (
      shouldOpenResolvePrompt({
        intent: match.intent,
        emergencyActive: isDemoEventActive(emergency),
        syncStatus: sync.status,
      })
    ) {
      dispatch({ type: "askResolve" });
    }
    const href = destination(match.intent);
    if (href) {
      router.push(href);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-forest">DERASH AI</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink">
          Live microphone uses Gemini after explicit consent. Typed phrases remain available
          if voice fails. Voice never auto-submits SOS.
        </p>
      </div>

      <DerashLiveVoice
        onHint={(intent) => applyLiveHint(intent)}
        onModelText={(text) =>
          setMessages((current) => [
            ...current,
            { id: current.length + 1, role: "derash", text },
          ])
        }
        onUserTranscript={(text) =>
          setMessages((current) => {
            const last = current[current.length - 1];
            if (last?.role === "you") {
              return [...current.slice(0, -1), { ...last, text }];
            }
            return [...current, { id: current.length + 1, role: "you", text }];
          })
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <section
          aria-labelledby="derash-typed-heading"
          className="rounded-3xl border border-sand bg-white p-5"
        >
          <h2 id="derash-typed-heading" className="text-xl font-semibold text-forest">
            Typed fallback
          </h2>
          <p
            role="status"
            aria-live="polite"
            className="mt-2 rounded-2xl bg-cream px-4 py-3 text-sm leading-6 text-forest"
          >
            Use approved phrases below when Live voice is unavailable or you prefer typing.
          </p>
          <div aria-live="polite" className="mt-4 space-y-3">
            {messages.map((message) => (
              <p
                key={message.id}
                className={`rounded-2xl px-4 py-3 text-sm leading-6 ${
                  message.role === "you" ? "bg-cream text-forest" : "bg-sand/50 text-ink"
                }`}
              >
                <span className="font-semibold">
                  {message.role === "you" ? "You" : "Derash"}:{" "}
                </span>
                {message.text}
              </p>
            ))}
          </div>
          <form
            className="mt-4 flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              submit(draft);
            }}
          >
            <label htmlFor={inputId} className="sr-only">
              Typed command
            </label>
            <input
              id={inputId}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Type an approved phrase"
              className="min-h-11 flex-1 rounded-full border border-forest/20 px-4 text-sm text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
            />
            <Button type="submit">Send</Button>
          </form>
        </section>
        <section
          aria-labelledby="phrases-heading"
          className="rounded-3xl bg-sand/60 p-5"
        >
          <h2 id="phrases-heading" className="text-lg font-semibold text-forest">
            Approved phrases
          </h2>
          <ul className="mt-3 space-y-2">
            {SUGGESTIONS.map((phrase) => (
              <li key={phrase}>
                <button
                  type="button"
                  onClick={() => submit(phrase)}
                  className="min-h-11 w-full rounded-2xl bg-white px-4 text-left text-sm font-medium text-forest hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  {phrase}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-5 text-ink/80">
            Also recognized:{" "}
            {APPROVED_PHRASES.filter(
              (phrase) => !SUGGESTIONS.map((item) => item.toLowerCase()).includes(phrase),
            ).join(", ")}
            .
          </p>
        </section>
      </div>
    </div>
  );
}
