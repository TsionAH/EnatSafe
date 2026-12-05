from app.models.records import TrustedContactRecord
from app.repositories.demo_repository import (
    ContactRepositoryError,
    DemoRepository,
    MAX_ACTIVE_TRUSTED_CONTACTS,
)
from app.schemas.contacts import (
    ContactCreateRequest,
    ContactMutationResponse,
    ContactUpdateRequest,
    DemoContactsResponse,
    TrustedContactSchema,
)
from app.schemas.profile import DemoProfileResponse, DemoUserSchema
from app.schemas.wearable import WearableDemoResponse, WearableDemoSchema


class DemoServiceError(Exception):
    def __init__(self, code: str, message: str) -> None:
        self.code = code
        self.message = message
        super().__init__(message)


def _to_schema(contact: TrustedContactRecord) -> TrustedContactSchema:
    return TrustedContactSchema(
        id=contact.id,
        user_id=contact.user_id,
        display_name=contact.display_name,
        relationship_label=contact.relationship_label,
        is_demo_record=contact.is_demo_record,
        is_active=contact.is_active,
        emergency_notifications_enabled=contact.emergency_notifications_enabled,
    )


class DemoService:
    def __init__(self, repository: DemoRepository) -> None:
        self._repository = repository

    def get_profile(self) -> DemoProfileResponse:
        profile = self._repository.get_profile()
        return DemoProfileResponse(
            profile=DemoUserSchema(
                id=profile.id,
                display_name=profile.display_name,
                preferred_language=profile.preferred_language.value,
                created_at=profile.created_at,
            ),
            is_simulated=True,
        )

    def list_contacts(self) -> DemoContactsResponse:
        contacts = [_to_schema(contact) for contact in self._repository.list_contacts()]
        return DemoContactsResponse(
            contacts=contacts,
            is_simulated=True,
            max_active_contacts=MAX_ACTIVE_TRUSTED_CONTACTS,
        )

    def create_contact(self, payload: ContactCreateRequest) -> ContactMutationResponse:
        try:
            contact = self._repository.create_contact(
                display_name=payload.display_name,
                relationship_label=payload.relationship_label,
                is_active=payload.is_active,
                emergency_notifications_enabled=payload.emergency_notifications_enabled,
            )
        except ContactRepositoryError as exc:
            raise DemoServiceError(exc.code, exc.message) from exc
        return ContactMutationResponse(contact=_to_schema(contact), is_simulated=True)

    def update_contact(
        self, contact_id: str, payload: ContactUpdateRequest
    ) -> ContactMutationResponse:
        try:
            contact = self._repository.update_contact(
                contact_id,
                display_name=payload.display_name,
                relationship_label=payload.relationship_label,
                is_active=payload.is_active,
                emergency_notifications_enabled=payload.emergency_notifications_enabled,
            )
        except ContactRepositoryError as exc:
            raise DemoServiceError(exc.code, exc.message) from exc
        return ContactMutationResponse(contact=_to_schema(contact), is_simulated=True)

    def delete_contact(self, contact_id: str) -> None:
        try:
            self._repository.delete_contact(contact_id)
        except ContactRepositoryError as exc:
            raise DemoServiceError(exc.code, exc.message) from exc

    def list_eligible_notification_contacts(self) -> list[TrustedContactRecord]:
        return self._repository.list_eligible_notification_contacts()

    def get_wearable(self) -> WearableDemoResponse:
        wearable = self._repository.get_wearable()
        return WearableDemoResponse(
            wearable=WearableDemoSchema(
                id=wearable.id,
                demo_name=wearable.demo_name,
                connection_state=wearable.connection_state.value,
                battery_percent=wearable.battery_percent,
                is_simulated=wearable.is_simulated,
            ),
            is_simulated=True,
        )
