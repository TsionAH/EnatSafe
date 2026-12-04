export const DEMO_CONTACTS = [
  { id: "demo-contact-a", displayName: "Demo contact A", relationship: "Sister" },
  { id: "demo-contact-b", displayName: "Demo contact B", relationship: "Friend" },
] as const;

export const SUPPORT_CATEGORIES = [
  {
    id: "healthcare",
    title: "Healthcare",
    detail: "No verified healthcare organization is listed in this demonstration.",
  },
  {
    id: "legal",
    title: "Legal support",
    detail: "No verified legal-support organization is listed in this demonstration.",
  },
  {
    id: "psychosocial",
    title: "Psychosocial support",
    detail: "No verified psychosocial organization is listed in this demonstration.",
  },
  {
    id: "protection",
    title: "Protection services",
    detail: "No verified protection service is listed in this demonstration.",
  },
] as const;

export const CALL_OPTION_CATEGORIES = [
  "Emergency services, as a future category only",
  "A trusted contact, as a future category only",
] as const;
