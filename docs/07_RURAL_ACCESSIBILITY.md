# 07 — Rural Accessibility

## Design objective

Explore access paths that do not assume every user owns a smartphone or has reliable mobile data.

The hackathon build itself runs in a smartphone browser. It does not deliver help over USSD, SMS, or an independent wearable.

## Access paths

### Smartphone
- Full EnatSafe web experience for the hackathon demo.
- Typed interaction is the working path. Voice stays off until speech recognition is approved.
- Permission-aware location preview, kept on the device.
- Offline or captive-portal conditions show an offline status. They do not queue a real alert for later sending.

### Basic phone
- Future USSD/SMS service, subject to telecom partnership, cost, coverage, language, and safety review.
- The prototype may include an explanation screen only.
- Not implemented as a real service in the hackathon prototype.

### Wearable — lower-cost concept
- Physical SOS button.
- Bluetooth connection to a nearby compatible phone.
- Depends on that phone and its connectivity for any future remote communication.
- Does not independently send location.
- In the simulator, the button reaches the confirmation step. It does not transmit an alert and it does not skip confirmation.

### Wearable — independent concept
- Physical button.
- GNSS/GPS receiver for location.
- Cellular modem/SIM and suitable network coverage to transmit.
- Higher cost, power consumption, charging, durability, and maintenance requirements.
- Not a connected device in this prototype.

## Connectivity truth

GPS determines location; it does not transmit it. Remote notification needs a communication channel. If no suitable network is available, the device cannot guarantee remote delivery. It may indicate a locally stored pending demo state, but must not claim help has been contacted.

A browser geolocation reading also does not notify anyone. The prototype must not describe that reading as a sent location.

## Research needed

- Rural network coverage and reliability.
- Device cost and charging access.
- Local-language usability.
- Community safety and privacy concerns, including shared and monitored phones.
- Trusted referral partners.
- User research with appropriate safeguarding and consent.
- Repair, replacement, and support model.
- Data cost of maps, media, and background sync. The prototype avoids those costs by not loading tile maps or background sync.

## Hackathon demo

Use an interactive wearable simulation. Label all device states as simulated. The simulated SOS control follows `docs/06_EMERGENCY_WORKFLOW.md`. Do not claim physical hardware exists unless the team has built and tested it.

Use a basic-phone explanation screen that says the USSD/SMS path is future work, not a live service.
