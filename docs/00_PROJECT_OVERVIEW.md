# 00 — Project Overview

## Product

**EnatSafe — Powered by Derash AI**

Tagline: **Your voice. Your safety. Your connection.**

"Derash AI" is the name of the assistant. The hackathon prototype matches a fixed phrase list. It does not call a generative model.

## Vision

Make access to safety information and trusted support easier for women and girls, including people who have limited access to smartphones, connectivity, or digital literacy.

## Problem framing

Some people may face barriers to seeking help: fear, limited connectivity, lack of private device access, distance from services, language barriers, and uncertainty about where to turn. The product must be designed with local organizations and people with lived expertise; this prototype does not claim to solve GBV response by itself.

## Product pillars

1. **Derash voice assistant:** voice-first access to a small set of clearly defined functions. Typed input is always available, and it is the working input until speech recognition is explicitly approved.
2. **Emergency assistance workflow:** user-controlled SOS flow, location preview, trusted-contact alert simulation, and a non-dialable call-options screen.
3. **Support directory:** discover relevant healthcare, legal, psychosocial, and protection services using verified information only.
4. **Inclusive access:** explore wearable and basic-phone access for future implementation.

## Target users

- Smartphone users who need simple access to safety information.
- People who prefer voice interaction or local-language interfaces.
- People using basic phones or living in areas with limited connectivity. The prototype explains those paths; it does not deliver USSD, SMS, or an independent wearable.
- Support organizations are a future referral audience, only where a safe and verified referral model exists. This prototype does not give organizations a login or access to user records.

## Hackathon prototype boundaries

The prototype demonstrates user experience and technical feasibility. It does not provide actual police dispatch, emergency response, guaranteed location delivery, clinical/legal advice, a functioning independent wearable, or a working USSD/SMS channel.

The hackathon build runs in a smartphone browser.

Use fictional users and synthetic data only. No real survivor stories, contact details, audio, or case files.

## Success criteria

- A user can navigate the app without confusion.
- Derash maps the approved demo phrases and no others.
- The wake phrase only opens the assistant.
- Ambiguous or unlisted speech does not trigger emergency actions.
- SOS produces a clearly labelled simulated event only after explicit confirmation.
- Location is shown only after permission, stays on the device, and includes an accuracy/status explanation.
- The support directory lists independently verified records only. With none available, it shows an empty state and does not invent organizations.
- Rural-access limitations are honestly explained.
- The demo can be completed reliably in under three minutes.
