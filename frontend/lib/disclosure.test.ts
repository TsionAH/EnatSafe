import assert from "node:assert/strict";
import test from "node:test";

import { DEMO_ALERT_LABEL, PROTOTYPE_DISCLOSURE } from "./disclosure.ts";

test("prototype disclosure matches the canonical safety label", () => {
  assert.equal(
    PROTOTYPE_DISCLOSURE,
    "Hackathon demonstration only. Alerts and integrations are simulated. This prototype does not contact emergency services.",
  );
});

test("demo alert label does not claim delivery", () => {
  assert.equal(
    DEMO_ALERT_LABEL,
    "Demo alert created — not sent to emergency services.",
  );
});
