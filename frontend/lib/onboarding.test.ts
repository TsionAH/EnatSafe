import assert from "node:assert/strict";
import test from "node:test";

import {
  loginDemoRegistration,
  saveDemoRegistration,
  validateDemoLogin,
  validateRegistration,
} from "./onboarding.ts";

test("registration rejects empty names and mismatched passwords", () => {
  assert.match(
    validateRegistration({
      fullName: " ",
      demoIdentityLabel: "Demo-01",
      password: "secret1",
      confirmPassword: "secret1",
    }) ?? "",
    /full name/i,
  );
  assert.match(
    validateRegistration({
      fullName: "Demo User",
      demoIdentityLabel: "Demo-01",
      password: "secret1",
      confirmPassword: "other",
    }) ?? "",
    /do not match/i,
  );
});

test("registration rejects National ID shaped values", () => {
  const message = validateRegistration({
    fullName: "Demo User",
    demoIdentityLabel: "1234567890123",
    password: "secret1",
    confirmPassword: "secret1",
  });
  assert.match(message ?? "", /National ID/i);
});

test("registration accepts synthetic demo labels", () => {
  assert.equal(
    validateRegistration({
      fullName: "Demo User",
      demoIdentityLabel: "demo-label-A",
      password: "secret1",
      confirmPassword: "secret1",
    }),
    null,
  );
});

test("login validates identity label and resumes matching session", () => {
  assert.match(validateDemoLogin(" ") ?? "", /demo identity/i);

  const memory = new Map<string, string>();
  const storage = {
    getItem(key: string) {
      return memory.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      memory.set(key, value);
    },
    removeItem(key: string) {
      memory.delete(key);
    },
  };
  (globalThis as { window?: unknown }).window = {
    localStorage: storage,
    dispatchEvent() {
      return true;
    },
    addEventListener() {
      return undefined;
    },
    removeEventListener() {
      return undefined;
    },
  };

  saveDemoRegistration({
    fullName: "Demo User",
    demoIdentityLabel: "demo-user-A",
  });
  assert.equal(loginDemoRegistration("other-label"), null);
  const resumed = loginDemoRegistration("demo-user-A");
  assert.ok(resumed);
  assert.equal(resumed.fullName, "Demo User");
  assert.equal(resumed.demoIdentityLabel, "demo-user-A");
});
