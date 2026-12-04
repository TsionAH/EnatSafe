# 02 — System Architecture

## Proposed architecture

- Next.js + TypeScript frontend.
- FastAPI backend.
- PostgreSQL for persisted demo entities if time allows; in-memory/mock repository is acceptable for the first working slice.
- Browser speech recognition where supported; text input fallback is mandatory.
- Browser/device geolocation only after permission.
- Simulated notification adapter for hackathon demonstrations.

## Main modules

1. `assistant`: speech/text input, intent parsing, response rendering.
2. `safety`: allow-listed command validation and state machine.
3. `emergency`: simulated event lifecycle.
4. `location`: permission-aware location retrieval and display.
5. `contacts`: synthetic trusted contacts.
6. `support`: service directory.
7. `wearable`: simulated device state.
8. `evidence`: synthetic metadata-only demonstration.
9. `dashboard`: aggregate demo activity.

## Architecture rules

- The frontend must not call an LLM and allow its free-form output to execute tools.
- AI/NLU returns a structured candidate intent. A deterministic validator checks it against an allow-list.
- High-impact actions require explicit user interaction and clear status.
- Backend validates all incoming payloads.
- Keep external integrations behind interfaces/adapters so simulations can later be replaced by verified integrations.
- No real emergency, SMS, police, or evidence-storage integration in this prototype.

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

Adapt this to the existing repository rather than blindly recreating it.

## Data flow

1. User enters a phrase or uses supported speech recognition.
2. Assistant converts it to text.
3. Intent parser returns a typed intent and confidence.
4. Validator accepts only known intents.
5. Ambiguous/low-confidence requests ask for clarification.
6. A deterministic workflow updates the demo state.
7. UI displays the actual result and whether it is simulated.

## Failure modes

- Speech recognition unsupported: show text input.
- Microphone denied: keep text input available.
- Location denied/unavailable: explain and continue without location.
- Offline: show offline status; do not claim remote delivery.
- Backend unavailable: show demo unavailable; do not fake successful delivery.
