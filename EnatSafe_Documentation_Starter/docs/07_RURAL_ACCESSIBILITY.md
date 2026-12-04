# 07 — Rural Accessibility

## Design objective

Explore access paths that do not assume every user owns a smartphone or has reliable mobile data.

## Access paths

### Smartphone
- Full EnatSafe web/mobile experience.
- Voice and typed interaction.
- Permission-aware location preview.

### Basic phone
- Future USSD/SMS service, subject to telecom partnership, cost, coverage, language, and safety review.
- Not implemented as a real service in the hackathon prototype.

### Wearable — lower-cost concept
- Physical SOS button.
- Bluetooth connection to a nearby compatible phone.
- Depends on that phone and its connectivity for remote communication.
- Does not independently send location.

### Wearable — independent concept
- Physical button.
- GNSS/GPS receiver for location.
- Cellular modem/SIM and suitable network coverage to transmit.
- Higher cost, power consumption, charging, durability, and maintenance requirements.

## Connectivity truth

GPS determines location; it does not transmit it. Remote notification needs a communication channel. If no suitable network is available, the device cannot guarantee remote delivery. It may indicate a locally stored pending event, but must not claim help has been contacted.

## Research needed

- Rural network coverage and reliability.
- Device cost and charging access.
- Local-language usability.
- Community safety and privacy concerns.
- Trusted referral partners.
- User research with appropriate safeguarding and consent.
- Repair, replacement, and support model.

## Hackathon demo

Use an interactive wearable simulation. Label all device states as simulated. Do not claim physical hardware exists unless the team has built and tested it.
