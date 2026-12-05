from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

from app.models.enums import EmergencyEventStatus


class ApiErrorDetail(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str
    message: str


class ApiErrorResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    error: ApiErrorDetail


class EmergencyEventSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    user_id: str
    status: EmergencyEventStatus
    created_at: datetime
    resolved_at: datetime | None
    is_simulated: Literal[True]


class EmergencyEventCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal[EmergencyEventStatus.HELP_REQUESTED]
    is_simulated: Literal[True]


class EmergencyEventStatusPatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: EmergencyEventStatus


class EmergencyEventResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event: EmergencyEventSchema
    is_simulated: Literal[True]


class EmergencyEventListResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[EmergencyEventSchema]
    is_simulated: Literal[True]
