"""Demo-only synthetic location-sharing endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.demo_location import (
    create_location_share_request,
    get_demo_site_info,
    get_location_share_request,
)
from app.schemas.location_share import (
    DemoSiteLocationResponse,
    LocationShareCreateRequest,
    LocationShareResponse,
)

router = APIRouter(prefix="/api/demo/location-share", tags=["demo-location-share"])


def _to_response(record) -> LocationShareResponse:
    return LocationShareResponse(
        request_id=record.request_id,
        status=record.status,
        created_at=record.created_at,
        site_id=record.site_id,
        latitude=record.latitude,
        longitude=record.longitude,
        reason=record.reason,
        is_simulated=True,
        contacts_emergency_services=False,
    )


@router.get("/site", response_model=DemoSiteLocationResponse)
def read_demo_site_location() -> DemoSiteLocationResponse:
    site = get_demo_site_info()
    return DemoSiteLocationResponse(
        site_id=site.site_id,
        label=site.label,
        latitude=site.latitude,
        longitude=site.longitude,
        is_synthetic=True,
        is_simulated=True,
    )


@router.post("/requests", response_model=LocationShareResponse)
def create_demo_location_share(
    payload: LocationShareCreateRequest,
) -> LocationShareResponse:
    if not payload.confirmed:
        raise HTTPException(
            status_code=400,
            detail={
                "error": {
                    "code": "confirmation_required",
                    "message": "Explicit confirmation is required before submitting a demo location-share request.",
                }
            },
        )
    record = create_location_share_request(
        site_id=payload.site_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    return _to_response(record)


@router.get("/requests/{request_id}", response_model=LocationShareResponse)
def read_demo_location_share(request_id: str) -> LocationShareResponse:
    record = get_location_share_request(request_id)
    if record is None:
        raise HTTPException(
            status_code=404,
            detail={
                "error": {
                    "code": "not_found",
                    "message": "Demo location-share request was not found.",
                }
            },
        )
    return _to_response(record)
