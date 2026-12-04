# 09 — Database and API Design

## Suggested entities

### DemoUser
- `id`
- `display_name` (fictional)
- `preferred_language`
- `created_at`

### TrustedContact
- `id`
- `user_id`
- `display_name` (fictional)
- `relationship_label`
- `is_demo_record`

### EmergencyEvent
- `id`
- `user_id`
- `status`
- `created_at`
- `resolved_at`
- `is_simulated`

### LocationSnapshot
- `id`
- `event_id`
- `latitude`
- `longitude`
- `accuracy_meters`
- `captured_at`
- `is_demo`

For the hackathon, keep location in frontend state or use fixed synthetic coordinates. Do not persist real browser coordinates.

### SupportOrganization
- `id`
- `name`
- `service_category`
- `region`
- `verification_status`
- `source_url`
- `last_verified_at`

Do not seed invented real-world organizations or contact information.

### WearableDemo
- `id`
- `demo_name`
- `connection_state`
- `battery_percent`
- `is_simulated`

### EvidenceMetadata
- `id`
- `event_id`
- `label`
- `created_at`
- `is_synthetic`

No actual audio file is stored in the prototype.

## Suggested API routes

- `GET /health`
- `GET /api/demo/profile`
- `GET /api/demo/contacts`
- `GET /api/support`
- `POST /api/assistant/interpret`
- `POST /api/demo/emergency-events`
- `GET /api/demo/emergency-events`
- `PATCH /api/demo/emergency-events/{event_id}/status`
- `GET /api/demo/wearable`

All `/demo/` routes must be clearly simulation-only.

## API rules

- Validate request and response schemas.
- Return explicit simulation status.
- Never expose secrets.
- Avoid logging transcripts, precise coordinates, or sensitive free text.
- Add authentication/authorization before any non-demo deployment.
- Add rate limiting and abuse controls before public deployment.
