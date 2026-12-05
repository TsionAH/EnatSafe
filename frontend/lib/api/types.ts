/** TypeScript mirrors of the FastAPI/Pydantic demo API contracts. */

export type PreferredLanguage = "en";

export type ConnectionState = "connected" | "disconnected";

export type VerificationStatus = "verified" | "unverified";

export type EmergencyEventStatus =
  | "HELP_REQUESTED"
  | "USER_CONFIRMED"
  | "DEMO_ALERT_CREATED"
  | "LOCATION_PREVIEWED"
  | "DEMO_CONTACT_NOTIFICATION"
  | "RESOLVED"
  | "CANCELLED";

export type HealthResponse = {
  status: string;
  service: string;
  mode: string;
};

export type DemoUser = {
  id: string;
  display_name: string;
  preferred_language: PreferredLanguage;
  created_at: string;
};

export type DemoProfileResponse = {
  profile: DemoUser;
  is_simulated: boolean;
};

export type TrustedContact = {
  id: string;
  user_id: string;
  display_name: string;
  relationship_label: string;
  is_demo_record: boolean;
  is_active: boolean;
  emergency_notifications_enabled: boolean;
};

export type DemoContactsResponse = {
  contacts: TrustedContact[];
  is_simulated: boolean;
  max_active_contacts: number;
};

export type ContactCreateRequest = {
  display_name: string;
  relationship_label: string;
  is_active?: boolean;
  emergency_notifications_enabled?: boolean;
};

export type ContactUpdateRequest = {
  display_name?: string;
  relationship_label?: string;
  is_active?: boolean;
  emergency_notifications_enabled?: boolean;
};

export type ContactMutationResponse = {
  contact: TrustedContact;
  is_simulated: boolean;
};

export type SimulatedNotificationStatus =
  | "SIMULATED_PENDING"
  | "SIMULATED_ACCEPTED"
  | "SIMULATED_FAILED";

export type SimulatedNotification = {
  id: string;
  emergency_event_id: string;
  report_id: string;
  trusted_contact_id: string;
  contact_display_name: string;
  contact_relationship_label: string;
  status: SimulatedNotificationStatus;
  created_at: string;
  updated_at: string;
  failure_reason: string | null;
  is_simulated: true;
  provider: string;
};

export type WearableDemo = {
  id: string;
  demo_name: string;
  connection_state: ConnectionState;
  battery_percent: number;
  is_simulated: boolean;
};

export type WearableDemoResponse = {
  wearable: WearableDemo;
  is_simulated: boolean;
};

export type SupportOrganization = {
  id: string;
  name: string;
  service_category: string;
  region: string;
  verification_status: VerificationStatus;
  source_url: string;
  last_verified_at: string;
};

export type SupportDirectoryResponse = {
  organizations: SupportOrganization[];
  empty_state: string;
  is_simulated: boolean;
};

export type EmergencyEvent = {
  id: string;
  user_id: string;
  status: EmergencyEventStatus;
  created_at: string;
  resolved_at: string | null;
  is_simulated: true;
};

export type EmergencyEventCreateRequest = {
  status: "HELP_REQUESTED";
  is_simulated: true;
};

export type EmergencyEventStatusPatchRequest = {
  status: EmergencyEventStatus;
};

export type EmergencyEventResponse = {
  event: EmergencyEvent;
  is_simulated: true;
};

export type EmergencyEventListResponse = {
  events: EmergencyEvent[];
  is_simulated: true;
};

export type ApiErrorDetail = {
  code: string;
  message: string;
};

export type ApiErrorBody = {
  error: ApiErrorDetail;
};
