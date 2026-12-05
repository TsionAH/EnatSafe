from dataclasses import dataclass
from datetime import datetime

from app.models.enums import ConnectionState, EmergencyEventStatus, PreferredLanguage


@dataclass(frozen=True)
class DemoUserRecord:
    id: str
    display_name: str
    preferred_language: PreferredLanguage
    created_at: datetime


@dataclass
class TrustedContactRecord:
    """Synthetic trusted-contact label. No phone numbers in this phase."""

    id: str
    user_id: str
    display_name: str
    relationship_label: str
    is_demo_record: bool
    is_active: bool = True
    emergency_notifications_enabled: bool = True


@dataclass(frozen=True)
class WearableDemoRecord:
    id: str
    demo_name: str
    connection_state: ConnectionState
    battery_percent: int
    is_simulated: bool


@dataclass
class EmergencyEventRecord:
    id: str
    user_id: str
    status: EmergencyEventStatus
    created_at: datetime
    resolved_at: datetime | None
    is_simulated: bool
