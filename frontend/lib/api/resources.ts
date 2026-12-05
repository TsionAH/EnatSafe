import { apiRequest } from "./client.ts";
import type {
  ContactCreateRequest,
  ContactMutationResponse,
  ContactUpdateRequest,
  DemoContactsResponse,
  DemoProfileResponse,
  EmergencyEventCreateRequest,
  EmergencyEventListResponse,
  EmergencyEventResponse,
  EmergencyEventStatus,
  EmergencyEventStatusPatchRequest,
  HealthResponse,
  SupportDirectoryResponse,
  WearableDemoResponse,
} from "./types.ts";

export function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/health");
}

export function getProfile(): Promise<DemoProfileResponse> {
  return apiRequest<DemoProfileResponse>("/api/demo/profile");
}

export function getContacts(): Promise<DemoContactsResponse> {
  return apiRequest<DemoContactsResponse>("/api/demo/contacts");
}

export function createContact(
  body: ContactCreateRequest,
): Promise<ContactMutationResponse> {
  return apiRequest<ContactMutationResponse>("/api/demo/contacts", {
    method: "POST",
    body,
  });
}

export function updateContact(
  contactId: string,
  body: ContactUpdateRequest,
): Promise<ContactMutationResponse> {
  return apiRequest<ContactMutationResponse>(
    `/api/demo/contacts/${encodeURIComponent(contactId)}`,
    {
      method: "PATCH",
      body,
    },
  );
}

export function deleteContact(contactId: string): Promise<null> {
  return apiRequest<null>(`/api/demo/contacts/${encodeURIComponent(contactId)}`, {
    method: "DELETE",
  });
}

export function getWearable(): Promise<WearableDemoResponse> {
  return apiRequest<WearableDemoResponse>("/api/demo/wearable");
}

export function getSupport(): Promise<SupportDirectoryResponse> {
  return apiRequest<SupportDirectoryResponse>("/api/support");
}

export function createEmergencyEvent(): Promise<EmergencyEventResponse> {
  const body: EmergencyEventCreateRequest = {
    status: "HELP_REQUESTED",
    is_simulated: true,
  };
  return apiRequest<EmergencyEventResponse>("/api/demo/emergency-events", {
    method: "POST",
    body,
  });
}

export function listEmergencyEvents(): Promise<EmergencyEventListResponse> {
  return apiRequest<EmergencyEventListResponse>("/api/demo/emergency-events");
}

export function patchEmergencyStatus(
  eventId: string,
  status: EmergencyEventStatus,
): Promise<EmergencyEventResponse> {
  const body: EmergencyEventStatusPatchRequest = { status };
  return apiRequest<EmergencyEventResponse>(
    `/api/demo/emergency-events/${encodeURIComponent(eventId)}/status`,
    {
      method: "PATCH",
      body,
    },
  );
}
