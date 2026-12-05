import { ApiClientError, getApiBaseUrl } from "./client.ts";
import { DEMO_SITE_LOCATION } from "../demo-site-location.ts";

export type DemoSiteLocation = {
  site_id: string;
  label: string;
  latitude: number;
  longitude: number;
  is_synthetic: boolean;
  is_simulated: true;
};

export type LocationShareResponse = {
  request_id: string;
  status: "ACCEPTED" | "REJECTED";
  created_at: string;
  site_id: string;
  latitude: number;
  longitude: number;
  reason: string | null;
  is_simulated: true;
  contacts_emergency_services: false;
};

export async function getDemoSiteLocation(): Promise<DemoSiteLocation> {
  const response = await fetch(`${getApiBaseUrl()}/api/demo/location-share/site`);
  if (!response.ok) {
    throw new ApiClientError("Failed to load demo-site location.", {
      status: response.status,
    });
  }
  return (await response.json()) as DemoSiteLocation;
}

export async function createDemoLocationShareRequest(input: {
  confirmed: boolean;
  siteId?: string;
  latitude?: number;
  longitude?: number;
}): Promise<LocationShareResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/demo/location-share/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      site_id: input.siteId ?? DEMO_SITE_LOCATION.siteId,
      latitude: input.latitude ?? DEMO_SITE_LOCATION.latitude,
      longitude: input.longitude ?? DEMO_SITE_LOCATION.longitude,
      confirmed: input.confirmed,
    }),
  });
  if (!response.ok) {
    throw new ApiClientError("Demo location-share request failed.", {
      status: response.status,
    });
  }
  return (await response.json()) as LocationShareResponse;
}

export async function getDemoLocationShareRequest(
  requestId: string,
): Promise<LocationShareResponse> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/demo/location-share/requests/${encodeURIComponent(requestId)}`,
  );
  if (!response.ok) {
    throw new ApiClientError("Demo location-share status lookup failed.", {
      status: response.status,
    });
  }
  return (await response.json()) as LocationShareResponse;
}
