import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDiscordInitialResponse } from "./http-response";

describe("Discord initial HTTP response", () => {
  it("returns the exact deferred APPLICATION_COMMAND acknowledgement", async () => {
    const response = createDiscordInitialResponse(5);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/json");
    assert.equal(await response.text(), '{"type":5}');
  });

  it("keeps PING responses distinct from command acknowledgements", async () => {
    const response = createDiscordInitialResponse(1);

    assert.equal(response.status, 200);
    assert.equal(await response.text(), '{"type":1}');
  });
});
