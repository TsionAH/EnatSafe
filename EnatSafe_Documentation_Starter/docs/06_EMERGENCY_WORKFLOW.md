# 06 — Emergency Workflow

## Prototype state machine

```text
IDLE
  -> ASSISTANT_OPEN
  -> HELP_REQUESTED
  -> USER_CONFIRMED
  -> DEMO_ALERT_CREATED
  -> LOCATION_PREVIEWED (optional)
  -> DEMO_CONTACT_NOTIFICATION
  -> RESOLVED (user-confirmed)
```

Not every event needs a location. If permission is denied or location unavailable, continue with a clear status.

## User experience

- Explain what the button/command does.
- Use a clear confirmation step for the hackathon simulation.
- Show the exact information that would be included in a future alert.
- Use synthetic contacts and a demo delivery adapter.
- Clearly say “Demo alert created — not sent to emergency services.”
- Provide an understandable cancel/resolve option.

## Real-world integration requirements (out of scope)

Before any real deployment, the team must verify:
- Local emergency numbers and routing with relevant authorities.
- Legal and telecom requirements.
- Service-provider consent and operational response.
- Data protection obligations.
- False-alert handling and user safety.
- Delivery receipts and escalation limitations.

Never infer a police number or emergency-service capability. Never state that police have been notified unless a verified integration actually confirms it.
