from datetime import UTC, datetime

from app.models.enums import ConnectionState, PreferredLanguage
from app.models.records import DemoUserRecord, TrustedContactRecord, WearableDemoRecord


class DemoRepository:
    """In-memory synthetic fixtures for the hackathon demonstration."""

    def __init__(self) -> None:
        self._profile = DemoUserRecord(
            id="demo-user-1",
            display_name="Demo user",
            preferred_language=PreferredLanguage.EN,
            created_at=datetime(2026, 12, 5, 0, 0, tzinfo=UTC),
        )
        self._contacts = [
            TrustedContactRecord(
                id="demo-contact-1",
                user_id=self._profile.id,
                display_name="Demo contact A",
                relationship_label="Sister",
                is_demo_record=True,
            ),
            TrustedContactRecord(
                id="demo-contact-2",
                user_id=self._profile.id,
                display_name="Demo contact B",
                relationship_label="Friend",
                is_demo_record=True,
            ),
        ]
        self._wearable = WearableDemoRecord(
            id="wearable-demo-1",
            demo_name="Simulation band",
            connection_state=ConnectionState.DISCONNECTED,
            battery_percent=76,
            is_simulated=True,
        )

    def get_profile(self) -> DemoUserRecord:
        return self._profile

    def list_contacts(self) -> list[TrustedContactRecord]:
        return self._contacts

    def get_wearable(self) -> WearableDemoRecord:
        return self._wearable
