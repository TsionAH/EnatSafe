# 05 — Derash AI Specification

## Purpose

Derash is a voice-first interface for accessing a small set of EnatSafe functions. It is not an autonomous emergency dispatcher and it is not a generative-model integration.

The hackathon matcher is a deterministic phrase table. Do not add an LLM or a hosted NLU API to classify commands.

## Interaction model

1. The user explicitly activates the assistant, or types a command without activating the microphone.
2. If speech capture is later approved, the UI shows a visible listening indicator while the microphone is actually capturing, and the same state is announced to assistive technology.
3. Until speech is approved, the assistant does not capture audio and does not show a listening indicator.
4. Text is normalized for case and surrounding whitespace, then matched to the phrase table.
5. An unlisted phrase returns `UNKNOWN` or a clarification prompt. It does not change emergency state.
6. A confirm control is required before the simulated emergency workflow creates an event.

## Initial intent schema

```json
{
  "intent": "REQUEST_HELP",
  "confidence": 1,
  "requires_confirmation": true,
  "source": "text",
  "matched_phrase": "i need help"
}
```

`confidence` is `1` when one approved phrase matches, and the action still obeys `requires_confirmation`. There is no model threshold. Unlisted input returns `UNKNOWN` with `confidence` `0` and `matched_phrase` `null`. That result must not start an emergency. An API response adds `"is_simulated": true` around this object.

Allowed intents:
- `OPEN_ASSISTANT`
- `REQUEST_HELP`
- `SHARE_LOCATION_PREVIEW`
- `SHOW_CALL_OPTIONS`
- `SHOW_TRUSTED_CONTACTS`
- `SHOW_SUPPORT_DIRECTORY`
- `MARK_USER_SAFE`
- `UNKNOWN`

`SHARE_LOCATION_PREVIEW` only displays a local preview after browser permission. It does not share, upload, or send location to contacts, the backend, logs, or map servers.

## Approved phrases

Match the full phrase only, after lower-casing and trimming. Do not stem, fuzzy-match, or treat a contained word as a command.

| Phrase | Intent | What happens |
| --- | --- | --- |
| Derash | `OPEN_ASSISTANT` | Open the assistant. No emergency event. |
| I need help | `REQUEST_HELP` | Show confirmation. No event until the user confirms. |
| Show my location | `SHARE_LOCATION_PREVIEW` | Explain location use, then request browser permission and preview locally. |
| Show call options | `SHOW_CALL_OPTIONS` | Open the non-dialable call-options screen. |
| Show trusted contacts | `SHOW_TRUSTED_CONTACTS` | Open fictional contacts. Send nothing. |
| Show support services | `SHOW_SUPPORT_DIRECTORY` | Open the directory. |
| I am safe | `MARK_USER_SAFE` | If a demo event is active, ask for confirmation before resolving it. If none is active, say so and do not create an event. |

“Show trusted contacts” is the phrase for the intent that previously had no documented utterance.

Anything else, including “help”, “SOS”, “I'm scared”, or a paraphrase that has not been added to this table, asks the user to repeat an approved phrase or to use the on-screen controls.

## Confirmation rules

- `REQUEST_HELP` requires an explicit confirm control before any demo event exists.
- `MARK_USER_SAFE` requires an explicit confirm control and must not silently erase an event.
- `SHARE_LOCATION_PREVIEW` requires the browser location permission. Denial continues without location.
- The other intents navigate or open the assistant. They do not create emergency events.
- No countdown may confirm an action.

## Safety rules

- Wake phrase opens the assistant only.
- No emotion, tone, or background audio inference.
- No free-form LLM tool execution.
- Unknown or unlisted phrases do not trigger emergency actions.
- Never transmit audio or transcripts to the EnatSafe backend, a speech vendor, or logs in this prototype.
- Do not implement always-on microphone capture.
- Do not request the microphone until speech recognition is approved.

## Language plan

- The English phrase table above is the first prototype.
- Amharic phrases may be added only after review by a fluent speaker and testing on target devices.
- Do not claim multilingual accuracy based on a few scripted examples.
- Typed English commands remain available.

## Testing

Test each approved phrase, unlisted paraphrases, the wake phrase alone, denied or absent microphone, and text input with speech disabled. Unlisted paraphrases must not create an emergency event.
