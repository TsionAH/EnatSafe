# Prompt 06 — Rural Access and Wearable Simulation

Read `docs/07_RURAL_ACCESSIBILITY.md`, `docs/06_EMERGENCY_WORKFLOW.md`, and `docs/08_SECURITY_AND_PRIVACY.md`.

This is Priority 3.

Build an interactive wearable concept simulator:
- Device name and simulated connection state (`connected` or `disconnected`).
- Simulated battery percentage.
- Physical SOS button that enters `HELP_REQUESTED` and waits for the same confirm control as the phone flow.
- Clearly labelled simulated event after confirmation.
- Explanation of Bluetooth-to-phone relay.
- Explanation of the independent cellular/GNSS version.
- Offline or no-network state with no false delivery claim.

Add a basic-phone/USSD concept screen that explains this is a future integration, not a live service.

Do not claim a real device is connected or that GPS transmits data. Do not create hardware-control code unless actual hardware is provided and explicitly requested. Do not skip confirmation.
