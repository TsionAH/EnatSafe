from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class SimulatedNotificationSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    emergency_event_id: str
    report_id: str
    trusted_contact_id: str
    contact_display_name: str
    contact_relationship_label: str
    status: Literal["SIMULATED_PENDING", "SIMULATED_ACCEPTED", "SIMULATED_FAILED"]
    created_at: str
    updated_at: str
    failure_reason: str | None = None
    is_simulated: Literal[True] = True
    provider: str


class EmergencyReportCreateRequest(BaseModel):
    """Confirmed demo report only. Extra fields (including GPS) are forbidden."""

    model_config = ConfigDict(extra="forbid")

    confirmed: bool = Field(
        description="User must explicitly confirm before a demo report is submitted."
    )
    is_simulated: Literal[True]


class EmergencyReportResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    report_id: str
    status: Literal["ACCEPTED", "REJECTED"]
    created_at: str
    event_id: str | None = None
    reason: str | None = None
    is_simulated: Literal[True] = True
    contacts_emergency_services: Literal[False] = False
    message: str
    notifications: list[SimulatedNotificationSchema] = Field(default_factory=list)
    notifications_are_simulated: Literal[True] = True
