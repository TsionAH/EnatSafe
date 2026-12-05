from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class DemoSiteLocationResponse(BaseModel):
    site_id: str
    label: str
    latitude: float
    longitude: float
    is_synthetic: bool
    is_simulated: Literal[True] = True


class LocationShareCreateRequest(BaseModel):
    site_id: str = Field(min_length=1)
    latitude: float
    longitude: float
    confirmed: bool = Field(
        description="User must explicitly confirm before a demo share request is created."
    )


class LocationShareResponse(BaseModel):
    request_id: str
    status: Literal["ACCEPTED", "REJECTED"]
    created_at: str
    site_id: str
    latitude: float
    longitude: float
    reason: str | None = None
    is_simulated: Literal[True] = True
    contacts_emergency_services: Literal[False] = False
