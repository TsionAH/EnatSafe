# Prompt 02 — Frontend Foundation

Read product requirements, UI/UX guidelines, architecture, privacy docs, and the Priority 1 section of `docs/11_IMPLEMENTATION_ROADMAP.md`.

This prompt is the Priority 1 shell. Intent matching details are Prompt 03. The emergency state machine is Prompt 04. Wearable, evidence, basic-phone, and dashboard screens are later priorities. Do not build those four screens here.

Build the responsive EnatSafe frontend for the first slice:
1. Welcome/onboarding, including the canonical disclosure.
2. Home / Derash assistant with typed commands and voice input shown as off.
3. Emergency confirmation and status shell, without skipping the confirm control.
4. Local location preview panel.
5. Trusted contacts using synthetic names and relationship labels only.
6. Support directory empty state.
7. Non-dialable call-options screen.

Requirements:
- Use consistent design tokens and accessible components.
- Mobile-first layout.
- Do not show a listening state while the microphone is off.
- Text command fallback is the primary input.
- Clear labels for all simulated functionality.
- No fake police branding, fake delivery receipts, invented service partners, `tel:` links, or real emergency numbers.
- Do not add real recording, calls, SMS, tile maps, or contact integrations.
- Do not request the microphone.

Start with navigation and the home screen, then complete one screen at a time. Run checks and report results. Do not commit or push.
