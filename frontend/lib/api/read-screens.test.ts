import assert from "node:assert/strict";
import test from "node:test";

import { ApiClientError } from "./client.ts";
import {
  loadContactsScreen,
  loadProfileScreen,
  loadSupportScreen,
  readScreenErrorMessage,
} from "./read-screens.ts";
import type {
  DemoContactsResponse,
  DemoProfileResponse,
  SupportDirectoryResponse,
} from "./types.ts";

const profileFixture: DemoProfileResponse = {
  profile: {
    id: "demo-user-1",
    display_name: "Demo user",
    preferred_language: "en",
    created_at: "2026-12-05T00:00:00Z",
  },
  is_simulated: true,
};

const contactsFixture: DemoContactsResponse = {
  contacts: [
    {
      id: "demo-contact-1",
      user_id: "demo-user-1",
      display_name: "Demo contact A",
      relationship_label: "Sister",
      is_demo_record: true,
      is_active: true,
      emergency_notifications_enabled: true,
    },
  ],
  is_simulated: true,
  max_active_contacts: 3,
};

const supportEmptyFixture: SupportDirectoryResponse = {
  organizations: [],
  empty_state: "No verified support organizations are available in this demonstration yet.",
  is_simulated: true,
};

test("loadProfileScreen returns backend profile data on success", async () => {
  const result = await loadProfileScreen(async () => profileFixture);
  assert.equal(result.status, "ok");
  if (result.status === "ok") {
    assert.deepEqual(result.data, profileFixture);
  }
});

test("loadContactsScreen returns backend contacts on success", async () => {
  const result = await loadContactsScreen(async () => contactsFixture);
  assert.equal(result.status, "ok");
  if (result.status === "ok") {
    assert.equal(result.data.contacts[0]?.display_name, "Demo contact A");
    assert.equal(result.data.contacts[0]?.relationship_label, "Sister");
  }
});

test("loadSupportScreen preserves the backend empty-state message", async () => {
  const result = await loadSupportScreen(async () => supportEmptyFixture);
  assert.equal(result.status, "ok");
  if (result.status === "ok") {
    assert.deepEqual(result.data.organizations, []);
    assert.equal(
      result.data.empty_state,
      "No verified support organizations are available in this demonstration yet.",
    );
  }
});

test("failed profile loads return an honest error and no fabricated profile", async () => {
  const result = await loadProfileScreen(async () => {
    throw new ApiClientError("The demo service is unavailable. Check that the backend is running.", {
      code: "network_error",
    });
  });
  assert.equal(result.status, "error");
  if (result.status === "error") {
    assert.match(result.message, /unavailable/i);
    assert.equal(Object.hasOwn(result, "data"), false);
  }
});

test("failed contacts loads do not fall back to local fabricated contacts", async () => {
  const result = await loadContactsScreen(async () => {
    throw new ApiClientError("The demo service returned an unexpected error.", {
      status: 500,
      code: "http_error",
    });
  });
  assert.equal(result.status, "error");
  if (result.status === "error") {
    assert.equal(Object.hasOwn(result, "data"), false);
    assert.doesNotMatch(result.message, /Demo contact A/);
  }
});

test("failed support loads do not invent organizations", async () => {
  const result = await loadSupportScreen(async () => {
    throw new Error("fetch failed");
  });
  assert.equal(result.status, "error");
  if (result.status === "error") {
    assert.equal(Object.hasOwn(result, "data"), false);
    assert.doesNotMatch(result.message, /organization/i);
  }
});

test("readScreenErrorMessage prefers ApiClientError messages", () => {
  assert.equal(
    readScreenErrorMessage(new ApiClientError("Typed failure", { code: "http_error", status: 503 })),
    "Typed failure",
  );
  assert.equal(
    readScreenErrorMessage("unexpected"),
    "The demo service is unavailable right now. No demonstration data is shown.",
  );
});
