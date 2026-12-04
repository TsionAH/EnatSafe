# 06 — Emergency Workflow

## Prototype state machine

Assistant presence and the emergency event are separate. Opening Derash is not an emergency transition.

### Assistant

- `IDLE`: the assistant is not in a listening session.
- `ASSISTANT_OPEN`: the user activated Derash or said the wake phrase. This state never creates an emergency event.

Stopping the assistant returns to `IDLE`. A matched intent may open a screen. Only `REQUEST_HELP` may enter the emergency flow, and only as far as `HELP_REQUESTED`.

### Emergency event

Create an event only after an explicit help request. Status values:

- `HELP_REQUESTED` — waiting for a confirm or cancel control.
- `USER_CONFIRMED` — the user confirmed this simulation.
- `DEMO_ALERT_CREATED` — a simulated event exists.
- `LOCATION_PREVIEWED` — optional local preview after permission. This does not mean location was transmitted.
- `DEMO_CONTACT_NOTIFICATION` — a simulated on-screen status for fictional contacts. This does not mean a message was sent.
- `RESOLVED` — the user confirmed that the demo event should be marked resolved.
- `CANCELLED` — the user explicitly cancelled. Do not show a successful notification for this event.

The confirm control may record `USER_CONFIRMED` and then `DEMO_ALERT_CREATED` in that order as one user action. Nothing may advance from `HELP_REQUESTED` without that control. A timer must not confirm, notify, or resolve.

### Allowed transitions

- `HELP_REQUESTED` → `USER_CONFIRMED` or `CANCELLED`
- `USER_CONFIRMED` → `DEMO_ALERT_CREATED` or `CANCELLED`
- `DEMO_ALERT_CREATED` → `LOCATION_PREVIEWED`, `DEMO_CONTACT_NOTIFICATION`, `RESOLVED`, or `CANCELLED`
- `LOCATION_PREVIEWED` → `DEMO_CONTACT_NOTIFICATION`, `RESOLVED`, or `CANCELLED`
- `DEMO_CONTACT_NOTIFICATION` → `RESOLVED` or `CANCELLED`

`RESOLVED` and `CANCELLED` are terminal for that event.

Location is optional. If permission is denied, location is unavailable, or the user skips it, stay on `DEMO_ALERT_CREATED` with a clear explanation and continue. The flow may go from `DEMO_ALERT_CREATED` to `DEMO_CONTACT_NOTIFICATION` without `LOCATION_PREVIEWED`.

`OPEN_ASSISTANT`, the wake phrase, `UNKNOWN`, clarification, and location denial have no transition into `HELP_REQUESTED`.

The on-screen SOS control and the simulated wearable button may enter `HELP_REQUESTED` only. They must not jump to `DEMO_ALERT_CREATED`.

Call options are a screen, not an event status.

## User experience

- Explain what the button or command does before confirmation.
- Show the exact information included in the simulated alert: fictional contact display names, the simulation label, and whether a local location preview exists. Do not include phone numbers or a payload that leaves the device.
- Use synthetic contacts and the on-screen demo adapter.
- When a demo event exists, display: “Demo alert created — not sent to emergency services.”
- Provide an understandable cancel control and a separate resolve confirmation.
- “I am safe” with no active event explains that there is nothing to resolve.

## Call options

The screen explains that placing a call is outside this prototype. It may name future categories, such as emergency services or a trusted contact, as non-actionable text.

It must not include a `tel:` link, a real emergency number, a copied local short code, or a control that opens the phone dialer.

## Real-world integration requirements (out of scope)

Before any real deployment, the team must verify:
- Local emergency numbers and routing with relevant authorities.
- Legal and telecom requirements.
- Service-provider consent and operational response.
- Data protection obligations.
- False-alert handling and user safety.
- Delivery receipts and escalation limitations.

Never infer a police number or emergency-service capability. Never state that police have been notified unless a verified integration actually confirms it.
