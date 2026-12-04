# Documentation audit — EnatSafe

**Date:** 4 December 2026  
**Scope:** Documentation only. No application code, dependencies, commits, or emergency integrations.  
**Source reviewed:** `EnatSafe_Documentation_Starter` (sibling of this repo).  
**Where the corrected docs live:** this repository. The starter folder was left unchanged so the original handout remains available.

This repo had no commits and no files when the audit started. The starter pack was copied in, then corrected so the files describe one system.

## 1. Files reviewed

Every Markdown file in the starter pack was read.

| File | Role |
| --- | --- |
| `AGENTS.md` | Rules for coding agents, including mandatory safety limits |
| `README.md` | Product summary, stack, and contribution workflow |
| `.github/PULL_REQUEST_TEMPLATE.md` | Pull-request checklist |
| `docs/00_PROJECT_OVERVIEW.md` | Vision, users, prototype boundaries, success criteria |
| `docs/01_PRODUCT_REQUIREMENTS.md` | MVP scope and non-functional requirements |
| `docs/02_SYSTEM_ARCHITECTURE.md` | Modules, data flow, failure modes |
| `docs/03_TECHNOLOGY_STACK.md` | Preferred technologies and environment variables |
| `docs/04_UI_UX_GUIDELINES.md` | Visual direction, screens, accessibility |
| `docs/05_DERASH_AI_SPECIFICATION.md` | Assistant behavior, intents, demo phrases |
| `docs/06_EMERGENCY_WORKFLOW.md` | Simulated emergency flow |
| `docs/07_RURAL_ACCESSIBILITY.md` | Smartphone, basic-phone, and wearable paths |
| `docs/08_SECURITY_AND_PRIVACY.md` | Hackathon data rules and do-no-harm constraints |
| `docs/09_DATABASE_AND_API.md` | Entities and routes |
| `docs/10_TESTING_STRATEGY.md` | Automated and manual checks |
| `docs/11_IMPLEMENTATION_ROADMAP.md` | Build order and time-boxing |
| `docs/12_HACKATHON_PITCH.md` | Pitch structure and claims to avoid |
| `docs/13_DEMO_SCENARIOS.md` | Demo scripts |
| `prompts/00_MASTER_AGENT_PROMPT.md` | Master instructions for an implementation agent |
| `prompts/01_PROJECT_SETUP.md` through `prompts/08_FINAL_HACKATHON_PREPARATION.md` | Phased build prompts |

No application source, tests, or dependency manifests existed to review.

## 2. Documentation strengths

The pack is unusually careful for a hackathon starter.

- Real emergency calls, SMS, police dispatch, and contact with real people are forbidden in `AGENTS.md`, the README, the privacy doc, the emergency doc, and the prompts.
- Survivor data is limited to synthetic records, and agents are told not to invent organizations, phone numbers, statistics, or partnerships.
- The wake phrase is defined as opening Derash only. Ambiguous commands are supposed to ask for clarification.
- An LLM is forbidden from executing emergency actions, and deterministic rules are preferred when they are safer.
- Covert and always-on recording is forbidden. The evidence concept is metadata-only.
- Location requires permission. The rural doc correctly says GPS does not transmit an alert.
- Simulations must be labelled, and the pitch lists claims that must not be made.
- Unverified support services are not supposed to be presented as real.
- Failure paths exist for denied microphone, denied location, offline use, and a down backend.
- Agent git permissions are explicit: no commit, push, deploy, or history rewrite without approval.
- The roadmap tells the team to cut scope rather than demo a broken end-to-end flow.
- The pull-request template already asked about simulation labels, secrets, and real emergency integrations.

Those rules were kept. The edits below close gaps where a later coding agent could still implement the wrong system.

## 3. Missing or incomplete requirements

### M1 — Emergency states did not include cancel

**Files:** `docs/06_EMERGENCY_WORKFLOW.md`, `docs/10_TESTING_STRATEGY.md`, `prompts/04_EMERGENCY_MODULE.md`  
**What was missing:** Cancel and resolve are required throughout the product docs, and tests are required to reject illegal transitions. The only diagram was a straight line from `IDLE` to `RESOLVED`, with no `CANCELLED` status and no illegal-transition list.  
**Why it matters:** An implementer cannot test “rejected transitions” against a diagram that never says which transitions are rejected.  
**Correction applied:** The workflow doc now separates assistant state from the emergency event, lists `CANCELLED`, and lists allowed transitions.

### M2 — Approved utterances were incomplete

**Files:** `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/05_DERASH_AI_SPECIFICATION.md`  
**What was missing:** `SHOW_TRUSTED_CONTACTS` and `UNKNOWN` were intents, but only some intents had phrases. “Low confidence” was a number in an example (`0.98`) with no threshold. Paraphrase testing was required, but no paraphrase list existed.  
**Why it matters:** An agent would invent synonyms, a fuzzy matcher, or a model score, and could treat “help” or “I’m scared” as an emergency command.  
**Correction applied:** Exact full-phrase matching only. `UNKNOWN` is documented. “Show trusted contacts” was added because that intent had no utterance. Unlisted paraphrases ask for clarification and do not start an emergency event. A richer synonym list is an open question, not an invitation to invent one.

### M3 — API contracts could not enforce the state machine

**Files:** `docs/09_DATABASE_AND_API.md`, `prompts/05_BACKEND_DEVELOPMENT.md`  
**What was missing:** Routes were named, but status values, illegal transitions, error shape, and forbidden fields were not. `LocationSnapshot` included latitude and longitude.  
**Why it matters:** The privacy doc says precise location is not persisted. A schema that stores coordinates tells the next agent to persist them anyway.  
**Correction applied:** Status enum matches the workflow. Create starts at `HELP_REQUESTED` only. Illegal patches do not change state. Coordinates, phone numbers, and audio are not accepted. The stored location entity was removed. A minimal error body was specified so failures do not echo sensitive input.

### M4 — Call options had no safe content

**Files:** `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/06_EMERGENCY_WORKFLOW.md`  
**What was missing:** The screen must not place a call, and the workflow doc says never to infer a police number. It never said what the screen shows instead, or that a `tel:` link is a call.  
**Why it matters:** A helpful agent will hard-code a local emergency short code and a dialer link.  
**Correction applied:** The screen is non-dialable explanatory text. No `tel:` links and no real emergency numbers.

### M5 — Trusted contacts could not be stored as specified

**Files:** `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/09_DATABASE_AND_API.md`  
**What was missing:** Onboarding says the user configures demo contacts. The API only had `GET /api/demo/contacts`, and the entity had no statement about phone numbers.  
**Why it matters:** One agent would add a contact write API with phone fields and an SMS-shaped payload. Another would ignore “configure”.  
**Correction applied:** Contacts are fictional session records with display name and relationship only. No phone field and no write API. This follows the existing “no real SMS” rule without inventing a messaging model.

### M6 — Basic-phone screen was not in the product screen list

**Files:** `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/04_UI_UX_GUIDELINES.md`, `docs/07_RURAL_ACCESSIBILITY.md`, `docs/11_IMPLEMENTATION_ROADMAP.md`, `prompts/06_WEARABLE_SIMULATION.md`  
**What was missing:** The rural doc, roadmap, and Prompt 06 require a future-path explanation. The requirements and UI screen lists did not include it.  
**Why it matters:** The prototype would either pretend USSD exists or drop the explanation the pitch depends on.  
**Correction applied:** The screen is specified as a labelled future-path explanation and scheduled in Priority 3, not the first slice.

### M7 — Versions, test runners, and component libraries were unnamed

**Files:** `docs/03_TECHNOLOGY_STACK.md`, `docs/11_IMPLEMENTATION_ROADMAP.md`, `prompts/01_PROJECT_SETUP.md`  
**What was missing:** “Accessible component primitives”, lint, and tests have no chosen tools. Node, Python, Next.js, and FastAPI versions were not pinned.  
**Why it matters:** Setup needs a concrete toolchain, but picking versions in the audit would freeze a choice the setup task can record from what it actually installs.  
**Correction applied:** The stack doc says versions are unpinned and must be written down during setup. Semantic HTML comes first; a component library needs a recorded reason. No versions were invented here.

### M8 — Accessibility acceptance criteria were qualitative

**Files:** `docs/04_UI_UX_GUIDELINES.md`, `docs/10_TESTING_STRATEGY.md`  
**What was missing:** Contrast ratio, target size, and the assistive-tech behavior of the listening state were not specified. The listening state was visual only.  
**Why it matters:** “Accessible” does not tell an implementer whether a color change alone is enough for “listening”.  
**Correction applied:** Listening and emergency status must be exposed to assistive technology, color cannot be the only status signal, and `prefers-reduced-motion` is required. Numeric WCAG targets and a minimum touch size were not invented; see open questions.

### M9 — Shared-phone threats had no product response

**Files:** `docs/08_SECURITY_AND_PRIVACY.md`, `docs/07_RURAL_ACCESSIBILITY.md`  
**What was missing:** The threat model names an abuser finding the app, a shared phone, and screenshots. No quick exit, disguise, or app lock was specified.  
**Why it matters:** Inventing a disguise mode would be a new safety feature and needs a human decision. Leaving the threat with zero guidance invites a loud siren, which can make the threat worse.  
**Correction applied:** A loud default alarm is forbidden, because that follows directly from the existing threat. Quick exit, disguise, and app lock stay unspecified and must not be invented during implementation.

## 4. Contradictions and inconsistencies

### X1 — Wake phrase flowed into SOS

**Files:** `docs/06_EMERGENCY_WORKFLOW.md` versus `AGENTS.md`, `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/05_DERASH_AI_SPECIFICATION.md`  
**Conflict:** The state diagram was `IDLE → ASSISTANT_OPEN → HELP_REQUESTED → …`. The other files say “Derash” only opens the assistant.  
**Why it matters:** A literal reading starts the emergency workflow when the assistant opens.  
**Correction applied:** Assistant states and emergency statuses are separate. The wake phrase cannot enter `HELP_REQUESTED`.

### X2 — LLM classifier versus deterministic phrases

**Files:** `docs/02_SYSTEM_ARCHITECTURE.md` versus `AGENTS.md`, `docs/03_TECHNOLOGY_STACK.md`, `docs/11_IMPLEMENTATION_ROADMAP.md`, `prompts/03_DERASH_AI_DEVELOPMENT.md`  
**Conflict:** Architecture said an AI/NLU component returns a candidate intent. The stack lists no model. The agent rules say not to add an AI dependency when rules are safer. Prompt 03 and the roadmap require deterministic mapping.  
**Why it matters:** “Derash AI” plus the NLU sentence is enough for an agent to send user phrases to a hosted model.  
**Correction applied:** The hackathon matcher is the phrase table. The product name is not a model integration. Adding a model later remains an open question.

### X3 — Web Speech API versus “do not transmit audio”

**Files:** `docs/03_TECHNOLOGY_STACK.md`, `docs/05_DERASH_AI_SPECIFICATION.md`, `prompts/03_DERASH_AI_DEVELOPMENT.md`, `AGENTS.md`  
**Conflict:** The stack recommended the Web Speech API. In Chrome and several other browsers that API uploads microphone audio to the browser vendor. Prompt 03 said not to send audio to a server, and the Derash spec said never to transmit audio.  
**Why it matters:** Implementing the stack as written breaks the privacy rule. Banning voice forever would also change the product vision without approval.  
**Correction applied:** Typed input is the working path. Microphone capture and the Web Speech API stay off until the owner picks one of the three options in the stack doc. This is a provisional safety hold, not a decision that voice is out of the product.

### X4 — Persist coordinates versus never persist coordinates

**Files:** `docs/09_DATABASE_AND_API.md` versus `docs/08_SECURITY_AND_PRIVACY.md`, `AGENTS.md`, `docs/13_DEMO_SCENARIOS.md`  
**Conflict:** Privacy text said not to persist precise coordinates. The suggested `LocationSnapshot` entity stored latitude and longitude.  
**Why it matters:** Schema suggestions become tables.  
**Correction applied:** Location preview is page memory only. No location endpoint and no stored coordinates.

### X5 — Live map versus do not upload precise location

**Files:** `README.md`, `docs/03_TECHNOLOGY_STACK.md`, `AGENTS.md`  
**Conflict:** The README allowed an OpenStreetMap display. A tile request for the user’s real position sends that position to the tile host. Agent rules say not to upload precise location.  
**Why it matters:** A normal map component publishes location even when the backend does not store it.  
**Correction applied:** The approved preview is a local panel. A map of the user’s real position is not approved. A later sample map must use fake coordinates and a visible sample label. Confirm or reject that hold in the open questions.

### X6 — “Synthetic support directory” versus “do not invent organizations”

**Files:** `docs/11_IMPLEMENTATION_ROADMAP.md`, `prompts/05_BACKEND_DEVELOPMENT.md` versus `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/09_DATABASE_AND_API.md`, `docs/00_PROJECT_OVERVIEW.md`  
**Conflict:** The overview allowed unverified entries if they were labelled. Requirements said to show verified organizations only, otherwise an empty state. The roadmap said “synthetic support directory”, which reads as fake NGOs.  
**Why it matters:** Fake directories with realistic numbers are a harmful demo, and they contradict the empty-state rule.  
**Correction applied:** The directory ships empty. Verified records can be added only by the owner after independent verification. The overview success criterion now matches that stricter rule.

### X7 — Wearable SOS skipped confirmation

**Files:** `prompts/06_WEARABLE_SIMULATION.md`, `docs/01_PRODUCT_REQUIREMENTS.md` versus `docs/06_EMERGENCY_WORKFLOW.md`, `AGENTS.md`  
**Conflict:** The wearable prompt said a button press shows a simulated event. Emergency rules require a confirm control before an event exists.  
**Why it matters:** The wearable demo would be the path that skips the safeguard.  
**Correction applied:** The simulated button enters `HELP_REQUESTED` and uses the same confirm control.

### X8 — “Admin dashboard” versus “do not build an administrator feature”

**Files:** `docs/04_UI_UX_GUIDELINES.md`, `prompts/02_FRONTEND_DEVELOPMENT.md` versus `AGENTS.md`, `docs/01_PRODUCT_REQUIREMENTS.md`  
**Conflict:** The UI list called the screen an admin/demo dashboard. Agent rules forbid an administrator feature that exposes survivor records. The overview also listed support organizations as a target user.  
**Why it matters:** Those words produce an organization portal.  
**Correction applied:** The screen is a synthetic demo dashboard with aggregate fake events. Support organizations are a future audience with no login in this prototype. No hackathon authentication, because the view must not hold sensitive records. Authentication remains required before any non-demo deployment.

### X9 — PostgreSQL was both required and optional

**Files:** `docs/03_TECHNOLOGY_STACK.md` versus `README.md`, `docs/02_SYSTEM_ARCHITECTURE.md`  
**Conflict:** The stack doc introduced PostgreSQL as the database for demo records. The README and architecture allow in-memory data for the first slice.  
**Why it matters:** Setup would spend the hackathon on a database the demo does not need, and a database is where coordinates would end up.  
**Correction applied:** Memory or local fixtures for the first slices. PostgreSQL only when persistence is actually required.

### X10 — PWA wording allowed background delivery

**Files:** `README.md`, `docs/03_TECHNOLOGY_STACK.md`  
**Conflict:** “Responsive web/PWA” can be read as a service worker that queues alerts until the network returns. The rural doc says a pending local state must not claim that help was contacted. The stack also says not to promise background wake-word listening.  
**Why it matters:** Background sync is an easy way to fake “it will send when online”.  
**Correction applied:** A PWA shell is optional. Background sync, push, and wake-word listeners are out of the prototype.

### X11 — Prompt 02 built the whole product during the first slice

**Files:** `prompts/02_FRONTEND_DEVELOPMENT.md` versus `docs/11_IMPLEMENTATION_ROADMAP.md`  
**Conflict:** Prompt 02 required wearable, evidence, and dashboard screens. The roadmap places those in Priorities 3 and 4, and tells the team to protect one vertical slice. Evidence and the dashboard had no later prompt of their own.  
**Why it matters:** An agent that follows prompts and an agent that follows the roadmap build different apps.  
**Correction applied:** Prompts 02–04 are Priority 1. Prompt 05 is Priority 2. Prompt 06 is Priority 3. Evidence and the dashboard are Priority 4, named on the roadmap. The roadmap now contains this map.

### X12 — Amharic could ship before review

**Files:** `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/04_UI_UX_GUIDELINES.md`, `docs/11_IMPLEMENTATION_ROADMAP.md`  
**Conflict:** Requirements say Amharic waits for a fluent speaker. The roadmap’s “language selection and reviewed sample translations” can be built as a switch full of unreviewed copy.  
**Why it matters:** Unreviewed crisis-language UI is a safety and quality failure, and it over-claims multilingual support.  
**Correction applied:** English is the only shipped language. A language switch appears only after review.

## 5. Security, privacy, and safety concerns

The mandatory limits in the task brief were already the intent of the pack. These are the places an agent could still violate them.

| ID | Risk | Why the original text allowed it | What the docs say now |
| --- | --- | --- | --- |
| S1 | Hosted speech uploads audio | Web Speech was recommended while audio upload was forbidden | Microphone stays off until you choose an option |
| S2 | Phrases sent to an LLM | Architecture asked for an NLU result | Phrase table only |
| S3 | Real coordinates stored or tiled | `LocationSnapshot` and OpenStreetMap | On-screen memory only |
| S4 | Real emergency numbers and dialer links | “Show call options” with no content rule | Non-dialable screen |
| S5 | SOS without confirmation, including wearable | Linear state diagram and wearable prompt | Shared state machine and confirm control |
| S6 | Wake word starts the emergency flow | Diagram order | Separate assistant state |
| S7 | Invented NGOs and phone numbers | “Synthetic support directory” | Empty verified list |
| S8 | Admin view of survivor records | “Admin/demo dashboard” and organization users | Synthetic aggregates, no organization login |
| S9 | Countdown auto-sends the alert | Not mentioned; common in SOS UI | Timers must not confirm, notify, or resolve |
| S10 | Loud siren on a monitored phone | Threat listed, no UI constraint | No loud alarm by default |
| S11 | Transcripts in server logs | Interpret route existed; logging was only “avoid” | Do not log phrases; typed matching can stay in the frontend |
| S12 | `is_simulated: false` or “police notified” status | Status was an open string | Closed status list; `is_simulated: true` required |
| S13 | Always-on or hidden recording | Already forbidden, but a record control could appear on the evidence screen | No record control in the MVP |

**Still unspecified, and intentionally not designed in this pass**

- Quick exit, app disguise, and app lock for shared phones.
- What the demo should do if someone can see the location preview over the user’s shoulder.
- Retention periods for a future system that stores real personal data. The privacy doc already postpones that until such data exists.
- A numeric confidence threshold. Exact match removed the need for one in this prototype.

Canonical user-facing strings now live in `docs/08_SECURITY_AND_PRIVACY.md` so screens, tests, and the pitch do not drift into “help is on the way”.

## 6. Technical and architecture concerns

- **Two runtimes.** Next.js and FastAPI are still the stack. The browser owns phrase matching and the location preview. FastAPI owns health, synthetic fixtures, and validated demo-event transitions. That split is now explicit, so the frontend does not need the interpret route in order to work.
- **Optional interpret route.** Prompt 05 leaves `POST /api/assistant/interpret` unimplemented unless you ask for it. Phrase matching stays in the frontend. If the route is added later, it must use the same phrase table and must not log the phrase.
- **First slice does not need PostgreSQL, a map SDK, or a speech SDK.** Adding them early fights the time-box and the privacy rules.
- **PWA is optional and inert.** Offline means an honest status, not a delayed send.
- **Error contract.** A small JSON error with `code` and `message` is specified so FastAPI’s default stack traces do not become the API.
- **One active event versus many.** The state machine describes a single event’s transitions. It does not say whether the user may have two open demo events. That remains open.
- **Repository layout** in the architecture doc is still a suggestion. Setup should adapt it to this repo, which already contains `docs/` and `prompts/` and does not yet contain `frontend/` or `backend/`.

## 7. Implementation dependencies

These are required before feature work, and none of them are installed yet.

| Dependency | Status |
| --- | --- |
| Node.js and a JavaScript package manager | Not pinned. Record during Prompt 01. |
| Next.js, React, TypeScript, Tailwind CSS, Lucide | Chosen family, unpinned versions |
| Python, FastAPI, Pydantic, a Python test runner | Chosen family, unpinned versions |
| Frontend lint, format, and test tools | Not chosen. Record during Prompt 01. |
| PostgreSQL and SQLAlchemy | Not in the first slice |
| LLM SDK, speech vendor, SMS provider, map SDK | Not approved |
| `.gitignore` and `.env.example` | To be created in Prompt 01, placeholders only |
| Browser geolocation | Used only after permission, not persisted |
| Web Speech API | Blocked on the open speech decision |

No CI configuration is specified. That is acceptable for the first local slice and is not required to start setup.

## 8. Recommended corrections

Applied items are already edited into the Markdown files. Items marked “needs your decision” were not guessed beyond the interim hold described.

### Critical

| ID | Files | Recommendation | Status |
| --- | --- | --- | --- |
| C1 | `docs/06_EMERGENCY_WORKFLOW.md`, Derash and agent docs | Do not chain “assistant open” into the emergency event. | Applied |
| C2 | `docs/03_TECHNOLOGY_STACK.md`, `docs/05_DERASH_AI_SPECIFICATION.md`, Prompt 03 | Keep the microphone off until you choose how speech may handle audio. Typed commands work in the meantime. | Interim hold applied. Choice needed. |
| C3 | `docs/09_DATABASE_AND_API.md`, `docs/08_SECURITY_AND_PRIVACY.md` | Do not persist or accept precise coordinates. | Applied |
| C4 | `docs/01_PRODUCT_REQUIREMENTS.md`, `docs/06_EMERGENCY_WORKFLOW.md` | Call options must not dial or show real emergency numbers. | Applied |
| C5 | `docs/02_SYSTEM_ARCHITECTURE.md`, `AGENTS.md` | Do not add an LLM to execute or classify emergency actions in the hackathon build. | Applied |

### High

| ID | Files | Recommendation | Status |
| --- | --- | --- | --- |
| H1 | `docs/03_TECHNOLOGY_STACK.md`, README | Do not send real coordinates to map tiles. Use a local panel. | Interim hold applied. Confirm if you want a live map. |
| H2 | Roadmap, Prompt 05, support-directory docs | Ship an empty directory. Do not invent organizations. | Applied |
| H3 | Wearable docs, Prompt 06, workflow doc | Wearable SOS uses the same confirmation step as on-screen SOS. | Applied |
| H4 | Prompt 02, `docs/11_IMPLEMENTATION_ROADMAP.md` | Make prompt order match roadmap priorities. | Applied |
| H5 | `docs/04_UI_UX_GUIDELINES.md`, overview | Rename the admin dashboard to a synthetic demo view and remove organization access. | Applied |
| H6 | `docs/05_DERASH_AI_SPECIFICATION.md` | Match exact approved phrases only, and document the missing contacts phrase. | Applied |
| H7 | `docs/09_DATABASE_AND_API.md` | Publish the status list, forbidden fields, and a non-leaking error body. | Applied |
| H8 | README, stack doc | Treat PostgreSQL and background PWA sync as out of the first build. | Applied |

### Medium

| ID | Files | Recommendation | Status |
| --- | --- | --- | --- |
| M-a | `docs/04_UI_UX_GUIDELINES.md`, test doc | Announce listening and emergency status to assistive tech, and honor reduced motion. | Applied |
| M-b | `docs/01_PRODUCT_REQUIREMENTS.md`, API doc | Keep trusted contacts local, fictional, and without phone numbers. | Applied |
| M-c | UI and requirements docs | Add the basic-phone screen as a future explanation in Priority 3. | Applied |
| M-d | Language mentions across docs | Ship English only until a fluent speaker reviews Amharic. | Applied |
| M-e | `.github/PULL_REQUEST_TEMPLATE.md` | Check wake phrase, confirmation, coordinates, and dialer links. | Applied |
| M-f | `docs/08_SECURITY_AND_PRIVACY.md`, UI doc | Do not play a loud alarm by default. | Applied |
| M-g | Stack doc, Prompt 01 | Record real toolchain versions at setup instead of inventing them now. | Applied as an instruction |

### Low

| ID | Files | Recommendation | Status |
| --- | --- | --- | --- |
| L1 | `docs/12_HACKATHON_PITCH.md` | Extend the “claims to avoid” list so the pitch matches the product limits. | Applied |
| L2 | `docs/05_DERASH_AI_SPECIFICATION.md` | Consider renaming `SHARE_LOCATION_PREVIEW` to `PREVIEW_LOCATION` before code exists, so “share” is not implemented literally. | Not applied. The behavior text now says it does not transmit. |
| L3 | Test doc | Numeric contrast and touch-target checks. | Not applied. Needs a target if you want one. |
| L4 | Workflow doc | Decide whether more than one demo event may be active. | Not applied. |

## 9. Open questions requiring human decisions

1. **Speech.** Which option should the hackathon use: typed input only, Web Speech with a disclosure that the browser vendor may receive audio, or a confirmed on-device recognizer? Until you answer, the docs keep the microphone off.
2. **Live map.** Should a later slice show the user’s real position on a tile map, knowing the tile host receives that position? Until you answer, the docs allow only a local coordinate panel, plus an optional map of obviously fake sample coordinates.
3. **Support-directory fixtures.** Should the demo stay on the empty state, or may it show obviously fictional, non-dialable sample rows that cannot be mistaken for real services? Until you answer, the docs use the empty state.
4. **Extra phrases.** Should any paraphrase beyond the exact table be recognized, for example “SOS” as a confirmed help request? Until you answer, unlisted phrases do not start the workflow.
5. **Intent id.** Should `SHARE_LOCATION_PREVIEW` be renamed before implementation?
6. **Concurrent demo events.** One active simulated event at a time, or several?
7. **Shared-phone protections.** Are quick exit, disguise, or an app lock in hackathon scope?
8. **Accessibility target.** Do you want a named contrast standard and a minimum touch-target size, or is the qualitative guidance enough?
9. **Toolchain.** Prompt 01 can choose current stable Node, Python, Next.js, and FastAPI versions and record them. Say if you want to pick those versions yourself first.
10. **Model assistance.** Confirm that the hackathon assistant stays on the phrase table, with no generative model. The docs now say that. A later model would need a new privacy review.

Questions 1 and 2 are the ones that block voice and map work. They do not block a typed, local, simulated vertical slice.

## 10. Final readiness assessment

The documentation now describes one hackathon system:

- a smartphone web app,
- typed Derash commands from a fixed phrase list,
- a confirmed, cancellable, simulated emergency flow,
- location preview that stays on the device,
- fictional contacts without phone numbers,
- an empty support directory,
- labelled wearable and basic-phone explanations later in the roadmap,
- no real calls, SMS, recording, survivor data, or emergency-service claims.

**Ready for review.** It is not approved for implementation until you accept this audit.

**Ready for Prompt 01 (repository setup) after that acceptance.** Setup does not need the speech or map decisions, as long as it does not add those integrations.

**Not ready for voice capture, a live map, Amharic, invented directory data, or any real emergency integration.** Those stay blocked by the open questions or by the existing safety rules.

The original starter folder was not modified. Nothing has been committed.

## Corrections that need your approval because they narrow the build

These are the strict readings used to remove contradictions. They are reversible.

- Microphone and Web Speech stay off until you choose a speech option.
- Real-position map tiles stay off until you allow them.
- The support directory stays empty rather than using fictional organizations.
- Only the exact phrase table is active, including the new line “Show trusted contacts”.
- Wearable SOS waits for confirmation.
- PostgreSQL, background PWA sync, and an LLM are outside the first build.
- Prompt 02 no longer builds wearable, evidence, and dashboard screens; those remain in the roadmap.

## Recommended next task

Stop here. After you approve this audit, and after you answer at least the speech question if you want voice in the first demo, the next task is **Prompt 01 — repository and project setup**. That task should create the skeleton, health route, and toolchain notes only. It should not start product features.
