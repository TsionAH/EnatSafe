from pydantic import BaseModel, ConfigDict

from app.models.enums import VerificationStatus


class SupportOrganizationSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    service_category: str
    region: str
    verification_status: VerificationStatus
    source_url: str
    last_verified_at: str


class SupportDirectoryResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    organizations: list[SupportOrganizationSchema]
    empty_state: str
    is_simulated: bool
