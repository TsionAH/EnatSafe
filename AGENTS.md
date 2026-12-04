# Instructions for AI Coding Agents

You are contributing to **EnatSafe — Powered by Derash AI**.

## 1. Read before acting

Before making changes, read:
- `README.md`
- `docs/00_PROJECT_OVERVIEW.md`
- `docs/01_PRODUCT_REQUIREMENTS.md`
- `docs/02_SYSTEM_ARCHITECTURE.md`
- `docs/05_DERASH_AI_SPECIFICATION.md`
- `docs/06_EMERGENCY_WORKFLOW.md`
- `docs/08_SECURITY_AND_PRIVACY.md`
- `docs/09_DATABASE_AND_API.md`
- `docs/11_IMPLEMENTATION_ROADMAP.md`
- `docs/DOCUMENTATION_AUDIT.md` if it lists open questions

Then read the document relevant to the requested task.

If the audit lists an unresolved question, do not answer it in code. Stop and ask the repository owner.

## 2. Working rules

- Inspect the repository and existing code before proposing changes.
- Do not overwrite working code or configuration without explaining why.
- Follow the documented architecture unless a change is necessary; document deviations.
- Work in small, testable increments.
- Keep TypeScript strict and Python type annotations where practical.
- Use accessible, responsive UI.
- Use synthetic demo users, contacts, locations, alerts, and case records only.
- Never put secrets, API keys, personal data, or credentials in source control.
- Add `.env.example` with placeholder variable names only.
- Never invent partner organizations, phone numbers, service availability, or emergency integrations.
- Label simulated features in both UI and documentation.
- Add tests for safety-critical state transitions and permission failures.
- Do not add an AI dependency when deterministic rules solve the requirement more safely.

## 3. Safety constraints — mandatory

- The prototype must not place real emergency calls, dispatch police, send real SMS, or contact real people.
- Do not claim that help has been contacted, an alert delivered, or a location shared unless a real integration exists and confirms the result.
- Emergency actions must use explicit, allow-listed intents and deterministic workflows. An LLM must never directly execute an emergency action.
- Wake phrase recognition only opens/listens to the assistant; it does not itself trigger SOS.
- Do not implement hidden, covert, or always-on recording.
- Recording, if represented, must be optional, visibly indicated, permission-based, and simulated with synthetic metadata for the hackathon.
- Do not upload audio, transcripts, or precise location in the prototype.
- Do not build an administrator feature that exposes sensitive survivor records.
- Use data minimization, clear consent, safe cancellation, and understandable status messages.
- If a command is ambiguous, ask for clarification rather than triggering an emergency workflow.
- Do not imply that GPS works without a communication channel or that offline alerts reach remote recipients.
- Include a clear statement that the demo is not a substitute for emergency services.
- Use the canonical demo labels in `docs/08_SECURITY_AND_PRIVACY.md`.
- A countdown must not confirm, call, notify, or resolve on the user's behalf.

## 4. Aligned prototype rules

These resolve contradictions in the original documentation. Follow them unless the owner changes them in the docs.

- Derash matches the approved phrases in `docs/05_DERASH_AI_SPECIFICATION.md` with deterministic, exact-phrase rules. Do not add an LLM, cloud NLU service, or speech-vendor SDK.
- Typed commands are mandatory. Microphone capture for speech recognition stays off until the owner resolves the Web Speech question in `docs/03_TECHNOLOGY_STACK.md`.
- `SHARE_LOCATION_PREVIEW` displays a local preview after permission. It does not transmit coordinates to contacts, the backend, logs, or map tile servers.
- The support directory is an honest empty state unless independently verified records exist. Do not seed invented organizations or contact details.
- Wearable SOS and the on-screen SOS control both enter the confirmed state machine in `docs/06_EMERGENCY_WORKFLOW.md`. A button press alone does not create a demo alert.
- The call-options screen is non-dialable: no `tel:` links and no real emergency numbers.
- The demo dashboard shows synthetic aggregates only. It is not an organization or administrator console.
- Trusted contacts are fictional session records. Do not collect or display dialable phone numbers.
- Do not play a loud alarm or siren by default.

## 5. Git and deployment permissions

You may inspect Git status and propose commands. You must not:
- commit,
- push,
- change remotes,
- create releases,
- deploy,
- publish,
- or modify GitHub settings

without explicit approval from the repository owner in the current task.

Never force-push or rewrite Git history.

## 6. Required response after each task

Report:
1. What you inspected.
2. What you changed.
3. Files created/modified.
4. Commands and tests run, with actual results.
5. Limitations or unimplemented requirements.
6. Any security/privacy implications.
7. The next recommended task.

Do not say a test passed unless you actually ran it and observed success.
