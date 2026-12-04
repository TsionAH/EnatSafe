import assert from "node:assert/strict";
import test from "node:test";

import { PROTOTYPE_DISCLOSURE } from "./disclosure.ts";

test("prototype disclosure matches the canonical safety label", () => {
  assert.equal(
    PROTOTYPE_DISCLOSURE,
    "Hackathon demonstration only. Alerts and integrations are simulated. This prototype does not contact emergency services.",
  );
});
