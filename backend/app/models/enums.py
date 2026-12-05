from enum import StrEnum


class PreferredLanguage(StrEnum):
    EN = "en"


class VerificationStatus(StrEnum):
    VERIFIED = "verified"
    UNVERIFIED = "unverified"


class ConnectionState(StrEnum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"


class EmergencyEventStatus(StrEnum):
    HELP_REQUESTED = "HELP_REQUESTED"
    USER_CONFIRMED = "USER_CONFIRMED"
    DEMO_ALERT_CREATED = "DEMO_ALERT_CREATED"
    LOCATION_PREVIEWED = "LOCATION_PREVIEWED"
    DEMO_CONTACT_NOTIFICATION = "DEMO_CONTACT_NOTIFICATION"
    RESOLVED = "RESOLVED"
    CANCELLED = "CANCELLED"
