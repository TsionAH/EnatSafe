import { ApiClientError, getApiBaseUrl } from "./client.ts";
import type { SimulatedNotification } from "./types.ts";

export type EmergencyReportResponse = {
  report_id: string;
  status: "ACCEPTED" | "REJECTED";
  created_at: string;
  event_id: string | null;
  reason: string | null;
  is_simulated: true;
  contacts_emergency_services: false;
  message: string;
  notifications: SimulatedNotification[];
  notifications_are_simulated: true;
};

export async function submitConfirmedDemoEmergencyReport(): Promise<EmergencyReportResponse> {
  const body = {
    confirmed: true,
    is_simulated: true as const,
  };
  const response = await fetch(`${getApiBaseUrl()}/api/demo/emergency-reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new ApiClientError("Demo emergency report submission failed.", {
      status: response.status,
    });
  }
  return (await response.json()) as EmergencyReportResponse;
}

export async function getDemoEmergencyReport(
  reportId: string,
): Promise<EmergencyReportResponse> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/demo/emergency-reports/${encodeURIComponent(reportId)}`,
  );
  if (!response.ok) {
    throw new ApiClientError("Demo emergency report lookup failed.", {
      status: response.status,
    });
  }
  return (await response.json()) as EmergencyReportResponse;
}
