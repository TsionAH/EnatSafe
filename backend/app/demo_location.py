"""In-memory synthetic demo-site location sharing (hackathon only)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from threading import Lock
from typing import Literal
from uuid import uuid4

# Synthetic sample coordinates — not a verified venue or real address.
DEMO_SITE_ID = "enatsafe-demo-site-synthetic"
DEMO_SITE_LABEL = "DEMO LOCATION — synthetic EnatSafe demo site (not a real address)"
DEMO_SITE_LATITUDE = 12.345678
DEMO_SITE_LONGITUDE = 98.765432
COORD_EPSILON = 1e-6

LocationShareStatus = Literal["ACCEPTED", "REJECTED"]


@dataclass(frozen=True)
class DemoSiteInfo:
    site_id: str
    label: str
    latitude: float
    longitude: float
    is_synthetic: bool
    is_simulated: bool


@dataclass
class LocationShareRecord:
    request_id: str
    status: LocationShareStatus
    created_at: str
    site_id: str
    latitude: float
    longitude: float
    reason: str | None
    is_simulated: bool


_lock = Lock()
_records: dict[str, LocationShareRecord] = {}


def get_demo_site_info() -> DemoSiteInfo:
    return DemoSiteInfo(
        site_id=DEMO_SITE_ID,
        label=DEMO_SITE_LABEL,
        latitude=DEMO_SITE_LATITUDE,
        longitude=DEMO_SITE_LONGITUDE,
        is_synthetic=True,
        is_simulated=True,
    )


def is_demo_site_coordinate(latitude: float, longitude: float) -> bool:
    return (
        abs(latitude - DEMO_SITE_LATITUDE) <= COORD_EPSILON
        and abs(longitude - DEMO_SITE_LONGITUDE) <= COORD_EPSILON
    )


def create_location_share_request(
    *,
    site_id: str,
    latitude: float,
    longitude: float,
) -> LocationShareRecord:
    created_at = datetime.now(timezone.utc).isoformat()
    request_id = f"locreq_{uuid4().hex[:12]}"

    if site_id != DEMO_SITE_ID or not is_demo_site_coordinate(latitude, longitude):
        record = LocationShareRecord(
            request_id=request_id,
            status="REJECTED",
            created_at=created_at,
            site_id=site_id,
            latitude=latitude,
            longitude=longitude,
            reason=(
                "Only the predefined synthetic demo-site coordinates are accepted. "
                "Browser/real geolocation must not be submitted."
            ),
            is_simulated=True,
        )
    else:
        record = LocationShareRecord(
            request_id=request_id,
            status="ACCEPTED",
            created_at=created_at,
            site_id=site_id,
            latitude=latitude,
            longitude=longitude,
            reason=None,
            is_simulated=True,
        )

    with _lock:
        _records[request_id] = record
    return record


def get_location_share_request(request_id: str) -> LocationShareRecord | None:
    with _lock:
        return _records.get(request_id)


def clear_location_share_requests_for_tests() -> None:
    with _lock:
        _records.clear()
