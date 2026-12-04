# 04 — UI/UX Guidelines

## Design direction

- Calm, trustworthy, clear, and accessible.
- Suggested palette: deep navy, indigo/lavender accents, teal for confirmed safe states, neutral backgrounds.
- Use red sparingly for emergency state, never as decoration.
- Large touch targets and readable typography.
- Mobile-first layout with a responsive demo dashboard on desktop.
- Do not play a loud alarm or siren by default. Status is visual and readable, including in a shared or monitored space.

## Core screens

1. Welcome/onboarding and permissions.
2. Home / Derash assistant.
3. Emergency workflow status.
4. Location preview (local panel, not a live tile map).
5. Trusted contacts.
6. Support directory.
7. Wearable simulation.
8. Evidence concept (metadata-only, no record control).
9. Synthetic demo dashboard. This is not an administrator or organization console.
10. Basic-phone / USSD concept. This is an explanation of a future path, not a live service, and it is built with the inclusion work rather than the first slice.

## Interaction principles

- Never hide the microphone state.
- Make it obvious when the app is listening. If speech is not approved or not capturing, say that voice input is off.
- Expose listening and emergency status to assistive technology, for example with an `aria-live` region, as well as visually.
- Provide text alternatives to voice.
- Do not rely on colour alone to communicate status.
- Respect `prefers-reduced-motion`.
- Use plain language and short instructions.
- Make cancellation and status resolution understandable.
- Do not auto-confirm on a timer.
- Do not use deceptive urgency, fake police branding, or fabricated partner logos.
- Distinguish simulated status from real device/browser status.
- Use the canonical labels in `docs/08_SECURITY_AND_PRIVACY.md`.

## Accessibility

- Keyboard navigation.
- Semantic headings and controls.
- Visible focus indicators.
- Sufficient contrast.
- Screen-reader labels.
- Avoid time-limited interactions.
- The shipped language is English. Show a language switch only after reviewed translations exist.
