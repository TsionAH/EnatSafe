import type { TrustedContact } from "./api/types.ts";
import type { ReadScreenResult } from "./api/read-screens.ts";
import type { DemoContactsResponse } from "./api/types.ts";

export function formatTrustedContactLabel(contact: TrustedContact): string {
  return `${contact.display_name} (${contact.relationship_label})`;
}

/**
 * Honest copy for the simulated contact notice.
 * Never invents contact names when loading failed or the list is empty.
 * Does not claim that a notification was sent.
 */
export function simulatedContactNoticeAudience(
  result: ReadScreenResult<DemoContactsResponse>,
): string {
  if (result.status === "error") {
    return `Trusted-contact labels could not be loaded (${result.message}). No notification was sent.`;
  }
  if (result.data.contacts.length === 0) {
    return "No fictional trusted-contact labels are listed for this demonstration. No notification was sent.";
  }
  const names = result.data.contacts.map(formatTrustedContactLabel).join(" and ");
  return `Shown for ${names}. This is a simulation only. No SMS, email, or message was sent to any person.`;
}
