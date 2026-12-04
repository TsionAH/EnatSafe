# 09 — Database and API Design

The first vertical slice may keep demo state in the browser and in backend memory. Do not add PostgreSQL until persistence is actually needed.

Every stored demo record is synthetic. Responses that represent a simulation include `"is_simulated": true`.

## Suggested entities

### DemoUser
- `id`
- `display_name` (fictional)
- `preferred_language` — `en` until reviewed translations exist
- `created_at`

### TrustedContact
- `id`
- `user_id`
- `display_name` (fictional)
- `relationship_label`
- `is_demo_record` — `true`

Do not add a phone number, email, or messaging handle. Contact configuration in the MVP is browser-session state. There is no contact write API.

### EmergencyEvent
- `id`
- `user_id`
- `status` — one of `HELP_REQUESTED`, `USER_CONFIRMED`, `DEMO_ALERT_CREATED`, `LOCATION_PREVIEWED`, `DEMO_CONTACT_NOTIFICATION`, `RESOLVED`, `CANCELLED`
- `created_at`
- `resolved_at`
- `is_simulated` — must be `true`; reject `false`

Do not store coordinates, transcripts, phone numbers, or a “delivered” / “police_notified” status on this record.

`USER_CONFIRMED` may be immediately followed by `DEMO_ALERT_CREATED` after the same confirm control. Clients may submit the resulting status only when the transition list in `docs/06_EMERGENCY_WORKFLOW.md` allows it.

### Location preview

Not a persisted entity.

After permission, the page may hold latitude, longitude, accuracy, and captured time in memory and render them. Do not add a location table, a location field on the event, or an endpoint that accepts coordinates.

The original `LocationSnapshot` fields for latitude and longitude are intentionally absent from stored data.

### SupportOrganization

Reserved for a future dataset that has been independently verified:
- `id`
- `name`
- `service_category`
- `region`
- `verification_status` — `verified` or `unverified`
- `source_url`
- `last_verified_at`

The hackathon seed is an empty list. The API returns only `verified` records, which means an empty list until a real verified dataset is added by the owner. Do not seed invented organizations, and do not add phone, email, or street-address fields.

### WearableDemo
- `id`
- `demo_name`
- `connection_state` — `connected` or `disconnected`
- `battery_percent`
- `is_simulated` — `true`

This fixture describes the simulator. Changing it does not talk to hardware. Wearable button behavior is UI state and uses the emergency state machine.

### EvidenceMetadata
- `id`
- `event_id`
- `label`
- `created_at`
- `is_synthetic` — `true`

No audio file, upload route, or binary column exists in the prototype.

## Routes

- `GET /health` — process is up. No demo data.
- `GET /api/demo/profile` — one fictional user.
- `GET /api/demo/contacts` — fictional contacts, or an empty list.
- `GET /api/support` — verified organizations only. Prototype response is an empty list plus an empty-state explanation.
- `POST /api/assistant/interpret` — optional. Body is the normalized text phrase. Response is the intent schema in `docs/05_DERASH_AI_SPECIFICATION.md`. Do not log, store, or forward the phrase. Frontend matching does not depend on this route.
- `POST /api/demo/emergency-events` — create `HELP_REQUESTED` only.
- `GET /api/demo/emergency-events` — list synthetic events for the demo user.
- `PATCH /api/demo/emergency-events/{event_id}/status` — body is `{ "status": "<allowed next status>" }`. Apply only legal transitions. On an illegal transition, return a client error and leave the stored status unchanged.
- `GET /api/demo/wearable` — the synthetic wearable fixture.

There is no route for location, audio, calls, SMS, contact writes, or evidence upload.

`POST /api/demo/emergency-events` creates `HELP_REQUESTED` only. Each later status change is one legal PATCH from the transition list. A single confirm click may send `HELP_REQUESTED` → `USER_CONFIRMED` and then `USER_CONFIRMED` → `DEMO_ALERT_CREATED` as two legal changes. It must not skip `USER_CONFIRMED`.

## Example interpret response

```json
{
  "intent": "UNKNOWN",
  "confidence": 0,
  "requires_confirmation": false,
  "source": "text",
  "matched_phrase": null,
  "is_simulated": true
}
```

Use `confidence: 1` only for an exact approved phrase. `UNKNOWN` uses `confidence: 0` and must not be treated as a low-confidence emergency.

## Example error

```json
{
  "error": {
    "code": "invalid_transition",
    "message": "That status change is not allowed."
  }
}
```

Use a stable `code` and a short `message`. Use HTTP 4xx for invalid input or illegal transitions. Do not return stack traces, phrases, coordinates, or phone numbers.

## API rules

- Validate request and response schemas.
- Return explicit simulation status on demo resources.
- Never expose secrets.
- Do not log transcripts, precise coordinates, contact labels entered by a user, or other sensitive free text.
- Reject any payload that sets `is_simulated` to `false`.
- Add authentication and authorization before any non-demo deployment.
- Add rate limiting and abuse controls before public deployment.
- The hackathon demo routes are local and contain synthetic data only. Do not expose them on a public host as if they were a real safety service.
