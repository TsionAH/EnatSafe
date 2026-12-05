from app.repositories.demo_repository import DemoRepository
from app.schemas.contacts import DemoContactsResponse, TrustedContactSchema
from app.schemas.profile import DemoProfileResponse, DemoUserSchema
from app.schemas.wearable import WearableDemoResponse, WearableDemoSchema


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
        contacts = [
            TrustedContactSchema(
                id=contact.id,
                user_id=contact.user_id,
                display_name=contact.display_name,
                relationship_label=contact.relationship_label,
                is_demo_record=contact.is_demo_record,
            )
            for contact in self._repository.list_contacts()
        ]
        return DemoContactsResponse(contacts=contacts, is_simulated=True)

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
