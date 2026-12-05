from pydantic import BaseModel, ConfigDict, Field


class TrustedContactSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    user_id: str
    display_name: str
    relationship_label: str
    is_demo_record: bool
    is_active: bool
    emergency_notifications_enabled: bool


class DemoContactsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    contacts: list[TrustedContactSchema]
    is_simulated: bool
    max_active_contacts: int = 3


class ContactCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    display_name: str = Field(min_length=1, max_length=80)
    relationship_label: str = Field(min_length=1, max_length=80)
    is_active: bool = True
    emergency_notifications_enabled: bool = True


class ContactUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    display_name: str | None = Field(default=None, min_length=1, max_length=80)
    relationship_label: str | None = Field(default=None, min_length=1, max_length=80)
    is_active: bool | None = None
    emergency_notifications_enabled: bool | None = None


class ContactMutationResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    contact: TrustedContactSchema
    is_simulated: bool = True
