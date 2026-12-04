# 05 — Derash AI Specification

## Purpose

Derash is a voice-first interface for accessing a small set of EnatSafe functions. It is not an autonomous emergency dispatcher.

## Interaction model

1. User explicitly activates the assistant.
2. UI shows a visible listening indicator.
3. Speech is transcribed where browser support exists.
4. Text or transcript is mapped to a known intent.
5. A deterministic validator checks the intent.
6. The app asks for clarification if uncertain.
7. A user confirmation is required for the simulated emergency workflow.

## Initial intent schema

```json
{
  "intent": "REQUEST_HELP",
  "confidence": 0.98,
  "requires_confirmation": true,
  "source": "speech"
}
```

Allowed intents:
- `OPEN_ASSISTANT`
- `REQUEST_HELP`
- `SHARE_LOCATION_PREVIEW`
- `SHOW_CALL_OPTIONS`
- `SHOW_TRUSTED_CONTACTS`
- `SHOW_SUPPORT_DIRECTORY`
- `MARK_USER_SAFE`
- `UNKNOWN`

## Safety rules

- Wake phrase opens assistant only.
- No emotion, tone, or background audio inference.
- No free-form LLM tool execution.
- Unknown/ambiguous phrase => ask user to repeat or use text.
- Emergency workflow requires clear intent and explicit confirmation.
- A phrase such as “I am safe” must not silently erase an event; show a confirmation/status flow.
- Never transmit audio in this prototype.
- Do not implement always-on microphone capture.

## Language plan

- English command set for first prototype.
- Amharic phrases may be added only after review by a fluent speaker and testing on target devices.
- Do not claim multilingual accuracy based on a few scripted examples.
- Provide typed command fallback.

## Demo commands

- “Derash” → open assistant.
- “I need help” → show emergency request confirmation.
- “Show my location” → request permission and preview location.
- “Show call options” → show locally configured call-options screen.
- “Show support services” → open directory.
- “I am safe” → show resolve-status confirmation.

## Testing

Test exact phrases, paraphrases, background noise, unsupported speech API, denied microphone, low confidence, and ambiguous wording.
