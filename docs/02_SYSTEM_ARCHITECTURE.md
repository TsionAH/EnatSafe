# 02 — System Architecture

## Proposed architecture

- Next.js App Router + TypeScript frontend.
- FastAPI backend.
- PostgreSQL for persisted demo entities only if a later slice needs persistence. The first working slice uses an in-memory or mock repository.
- Typed commands are mandatory.
- Browser speech recognition is not part of the approved build until the owner resolves the question in `docs/03_TECHNOLOGY_STACK.md`.
- Browser/device geolocation only after permission, held in page memory, and shown in a local panel.
- A simulated notification adapter that returns a fixed on-screen result. It has no network send, SMS provider, or push provider.

## Main modules

1. `assistant`: text input, exact phrase matching, response rendering. Speech capture stays behind the open decision.
2. `safety`: allow-listed command validation and state machine.
3. `emergency`: simulated event lifecycle.
4. `location`: permission-aware local preview.
5. `contacts`: synthetic trusted contacts without phone numbers.
6. `support`: verified-only directory. The prototype seed is empty.
7. `wearable`: simulated device state, using the same emergency confirmation rule.
8. `evidence`: synthetic metadata-only demonstration, with no audio.
9. `dashboard`: aggregate synthetic demo activity, not an admin console.

## Architecture rules

- The frontend must not call an LLM or send free-form model output into a tool executor.
- Phrase matching is deterministic and uses the approved list in `docs/05_DERASH_AI_SPECIFICATION.md`.
- The matcher may run in the frontend. If `POST /api/assistant/interpret` is implemented, it uses the same list, returns a structured intent, and does not log or store the phrase.
- High-impact actions require an explicit confirm control and a clear status.
- Backend validates all incoming payloads and rejects coordinates, phone numbers, audio, and illegal status transitions.
- Keep external integrations behind interfaces/adapters so simulations can later be replaced by verified integrations.
- No real emergency, SMS, police, map-tile, speech-vendor, or evidence-storage integration in this prototype.
- "Derash AI" does not mean a model API is required.

## Suggested repository layout

```text
frontend/
  app/
  components/
  features/
  lib/
  public/
backend/
  app/
    api/
    core/
    models/
    schemas/
    services/
    repositories/
  tests/
docs/
prompts/
```

Adapt this to the existing repository rather than blindly recreating it. `docs/` and `prompts/` are already present. Application folders do not exist until setup creates them.

## Data flow

1. The user types a phrase, or uses speech only after that path is approved and supported.
2. The assistant normalizes case and surrounding whitespace.
3. The deterministic matcher returns one allow-listed intent, or `UNKNOWN`.
4. Unlisted and overlapping phrases ask for clarification and change no emergency state.
5. A confirm control is required before a simulated emergency event is created.
6. A deterministic workflow updates the demo state.
7. The UI displays the actual result and whether it is simulated.

Opening the assistant is not step 1 of the emergency flow.

## Failure modes

- Speech recognition unsupported or not approved: show text input and do not show a listening indicator.
- Microphone denied: keep text input available.
- Location denied or unavailable: explain and continue without location.
- Offline: show offline status; do not claim remote delivery.
- Backend unavailable: show that the demo service is unavailable; do not fake successful delivery.
