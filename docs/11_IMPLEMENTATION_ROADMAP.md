# 11 — Implementation Roadmap

## How prompts map to this roadmap

- Prompt 01 — Priority 0
- Prompts 02, 03, and 04 — Priority 1
- Prompt 05 — Priority 2
- Prompt 06 — Priority 3
- Priority 4 has no separate prompt file
- Prompts 07 and 08 — Priority 5

Do not build later-priority screens during an earlier prompt.

## Priority 0 — Project foundation
- Inspect repository.
- Confirm stack and record installed versions in `docs/03_TECHNOLOGY_STACK.md`.
- Create a frontend/backend skeleton. The backend skeleton is health-only.
- Add linting, formatting, environment example, and README instructions.
- Keep `AGENTS.md` as the agent rules file. Do not add a second rules file that contradicts it.
- Do not add a speech vendor, map SDK, database server, or emergency integration in this phase.

## Priority 1 — Complete frontend vertical slice
- Responsive layout.
- Onboarding disclosure, home, and Derash text commands.
- Deterministic intent mapping from `docs/05_DERASH_AI_SPECIFICATION.md`.
- Simulated emergency workflow, including cancel and resolve.
- Local location permission and preview.
- Synthetic trusted contacts without phone numbers.
- Support directory empty state.
- Non-dialable call-options screen.

Wearable, evidence, basic-phone, and dashboard screens wait for later priorities.

## Priority 2 — Backend
- FastAPI health route.
- Pydantic schemas for the routes in `docs/09_DATABASE_AND_API.md`.
- Demo event endpoints with legal transitions only.
- Support directory endpoint returning an empty verified list.
- Error handling that does not echo sensitive input.
- In-memory synthetic fixtures. This slice does not need PostgreSQL.

## Priority 3 — Inclusion
- Wearable simulator using the emergency confirmation rule.
- Basic-phone/USSD concept screen, labelled as future work.
- Connectivity explanation, including that GPS does not transmit.
- Do not ship Amharic interface copy or commands until a fluent speaker has reviewed them.

## Priority 4 — Dashboard, evidence, and polish
- Synthetic event dashboard.
- Metadata-only evidence concept, with no record control.
- Accessibility review.
- Mobile browser testing.
- Error and empty states.

## Priority 5 — Hackathon readiness
- Run tests.
- Verify all simulated integrations are labelled.
- Prepare a 2–3 minute demo.
- Prepare the pitch outline.
- Prepare limitations and judge Q&A.

## Time-boxing rule

If a feature threatens the working end-to-end demo, reduce scope. A reliable vertical slice is more valuable than many incomplete modules. Typed help, confirmation, honest labels, and cancellation are the slice to protect. Speech recognition, live maps, PostgreSQL, and Amharic are not.
