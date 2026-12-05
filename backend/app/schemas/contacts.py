from pydantic import BaseModel, ConfigDict


class TrustedContactSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    user_id: str
    display_name: str
    relationship_label: str
    is_demo_record: bool


class DemoContactsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    contacts: list[TrustedContactSchema]
    is_simulated: bool
