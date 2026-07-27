import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { claimWorkflowSaveSubmission } from "./save-submission-guard";

describe("workflow Save submission guard", () => {
  it("allows only one mutation when Save is double-clicked", () => {
    const inFlight = { current: false };
    let writes = 0;
    const clickSave = () => {
      if (claimWorkflowSaveSubmission(inFlight, false)) {
        writes += 1;
      }
    };

    clickSave();
    clickSave();

    assert.equal(writes, 1);
    assert.equal(inFlight.current, true);
  });

  it("also blocks submission while the mutation reports pending", () => {
    assert.equal(claimWorkflowSaveSubmission({ current: false }, true), false);
  });
});
