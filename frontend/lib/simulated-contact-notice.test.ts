import assert from "node:assert/strict";
import test from "node:test";

import {
  formatTrustedContactLabel,
  simulatedContactNoticeAudience,
} from "./simulated-contact-notice.ts";
import type { TrustedContact } from "./api/types.ts";

const sampleContacts: TrustedContact[] = [
  {
    id: "demo-contact-1",
    user_id: "demo-user-1",
    display_name: "Demo contact A",
    relationship_label: "Sister",
    is_demo_record: true,
    is_active: true,
    emergency_notifications_enabled: true,
  },
  {
    id: "demo-contact-2",
    user_id: "demo-user-1",
    display_name: "Demo contact B",
    relationship_label: "Friend",
    is_demo_record: true,
    is_active: true,
    emergency_notifications_enabled: true,
  },
];

test("contact notice uses backend contact data labels", () => {
  assert.equal(formatTrustedContactLabel(sampleContacts[0]!), "Demo contact A (Sister)");
  const audience = simulatedContactNoticeAudience({
    status: "ok",
    data: { contacts: sampleContacts, is_simulated: true, max_active_contacts: 3 },
  });
  assert.match(audience, /Demo contact A \(Sister\)/);
  assert.match(audience, /Demo contact B \(Friend\)/);
  assert.match(audience, /No SMS, email, or message was sent/);
  assert.equal(audience.includes("demo-contact-a"), false);
});

test("empty contact responses do not invent names or imply a notification was sent", () => {
  const audience = simulatedContactNoticeAudience({
    status: "ok",
    data: { contacts: [], is_simulated: true, max_active_contacts: 3 },
  });
  assert.match(audience, /No fictional trusted-contact labels/);
  assert.match(audience, /No notification was sent/);
  assert.equal(audience.includes("Demo contact A"), false);
});

test("failed contact responses do not display misleading contact names", () => {
  const audience = simulatedContactNoticeAudience({
    status: "error",
    message: "The demo service is unavailable.",
  });
  assert.match(audience, /could not be loaded/i);
  assert.match(audience, /The demo service is unavailable/);
  assert.match(audience, /No notification was sent/);
  assert.equal(audience.includes("Sister"), false);
  assert.equal(audience.includes("Friend"), false);
});
