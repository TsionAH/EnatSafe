from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import PreferredLanguage


class DemoUserSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    display_name: str
    preferred_language: PreferredLanguage
    created_at: datetime


class DemoProfileResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    profile: DemoUserSchema
    is_simulated: bool
