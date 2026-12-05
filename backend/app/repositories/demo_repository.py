from datetime import UTC, datetime
from threading import Lock
from uuid import uuid4

from app.models.enums import ConnectionState, PreferredLanguage
from app.models.records import DemoUserRecord, TrustedContactRecord, WearableDemoRecord

MAX_ACTIVE_TRUSTED_CONTACTS = 3


class ContactRepositoryError(Exception):
    def __init__(self, code: str, message: str) -> None:
        self.code = code
        self.message = message
        super().__init__(message)


class DemoRepository:
    """In-memory synthetic fixtures for the demonstration."""

    def __init__(self) -> None:
        self._lock = Lock()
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
                is_active=True,
                emergency_notifications_enabled=True,
            ),
            TrustedContactRecord(
                id="demo-contact-2",
                user_id=self._profile.id,
                display_name="Demo contact B",
                relationship_label="Friend",
                is_demo_record=True,
                is_active=True,
                emergency_notifications_enabled=True,
            ),
        ]
        self._wearable = WearableDemoRecord(
            id="wearable-demo-1",
            demo_name="Simulation band",
            connection_state=ConnectionState.DISCONNECTED,
            battery_percent=76,
            is_simulated=True,
        )

    def reset_for_tests(self) -> None:
        """Restore seed contacts for isolated tests."""
        with self._lock:
            self._contacts = [
                TrustedContactRecord(
                    id="demo-contact-1",
                    user_id=self._profile.id,
                    display_name="Demo contact A",
                    relationship_label="Sister",
                    is_demo_record=True,
                    is_active=True,
                    emergency_notifications_enabled=True,
                ),
                TrustedContactRecord(
                    id="demo-contact-2",
                    user_id=self._profile.id,
                    display_name="Demo contact B",
                    relationship_label="Friend",
                    is_demo_record=True,
                    is_active=True,
                    emergency_notifications_enabled=True,
                ),
            ]

    def get_profile(self) -> DemoUserRecord:
        return self._profile

    def list_contacts(self) -> list[TrustedContactRecord]:
        with self._lock:
            return list(self._contacts)

    def get_contact(self, contact_id: str) -> TrustedContactRecord | None:
        with self._lock:
            for contact in self._contacts:
                if contact.id == contact_id:
                    return contact
            return None

    def count_active_contacts(self, *, exclude_id: str | None = None) -> int:
        with self._lock:
            return sum(
                1
                for contact in self._contacts
                if contact.is_active and contact.id != exclude_id
            )

    def create_contact(
        self,
        *,
        display_name: str,
        relationship_label: str,
        is_active: bool = True,
        emergency_notifications_enabled: bool = True,
    ) -> TrustedContactRecord:
        name = display_name.strip()
        relationship = relationship_label.strip()
        if not name or not relationship:
            raise ContactRepositoryError(
                "validation_error",
                "Display name and relationship label are required.",
            )
        with self._lock:
            if is_active:
                active_count = sum(1 for contact in self._contacts if contact.is_active)
                if active_count >= MAX_ACTIVE_TRUSTED_CONTACTS:
                    raise ContactRepositoryError(
                        "active_contact_limit",
                        f"At most {MAX_ACTIVE_TRUSTED_CONTACTS} active trusted contacts are allowed.",
                    )
            contact = TrustedContactRecord(
                id=f"demo-contact-{uuid4().hex[:8]}",
                user_id=self._profile.id,
                display_name=name,
                relationship_label=relationship,
                is_demo_record=True,
                is_active=is_active,
                emergency_notifications_enabled=emergency_notifications_enabled,
            )
            self._contacts.append(contact)
            return contact

    def update_contact(
        self,
        contact_id: str,
        *,
        display_name: str | None = None,
        relationship_label: str | None = None,
        is_active: bool | None = None,
        emergency_notifications_enabled: bool | None = None,
    ) -> TrustedContactRecord:
        with self._lock:
            contact = next((item for item in self._contacts if item.id == contact_id), None)
            if contact is None:
                raise ContactRepositoryError("not_found", "Trusted contact was not found.")

            next_active = contact.is_active if is_active is None else is_active
            if next_active and not contact.is_active:
                active_count = sum(
                    1 for item in self._contacts if item.is_active and item.id != contact_id
                )
                if active_count >= MAX_ACTIVE_TRUSTED_CONTACTS:
                    raise ContactRepositoryError(
                        "active_contact_limit",
                        f"At most {MAX_ACTIVE_TRUSTED_CONTACTS} active trusted contacts are allowed.",
                    )

            if display_name is not None:
                name = display_name.strip()
                if not name:
                    raise ContactRepositoryError(
                        "validation_error",
                        "Display name cannot be empty.",
                    )
                contact.display_name = name
            if relationship_label is not None:
                relationship = relationship_label.strip()
                if not relationship:
                    raise ContactRepositoryError(
                        "validation_error",
                        "Relationship label cannot be empty.",
                    )
                contact.relationship_label = relationship
            if is_active is not None:
                contact.is_active = is_active
            if emergency_notifications_enabled is not None:
                contact.emergency_notifications_enabled = emergency_notifications_enabled
            return contact

    def delete_contact(self, contact_id: str) -> None:
        with self._lock:
            for index, contact in enumerate(self._contacts):
                if contact.id == contact_id:
                    del self._contacts[index]
                    return
            raise ContactRepositoryError("not_found", "Trusted contact was not found.")

    def list_eligible_notification_contacts(self) -> list[TrustedContactRecord]:
        """Active contacts with simulated emergency notifications enabled."""
        with self._lock:
            return [
                contact
                for contact in self._contacts
                if contact.is_active and contact.emergency_notifications_enabled
            ]

    def get_wearable(self) -> WearableDemoRecord:
        return self._wearable
