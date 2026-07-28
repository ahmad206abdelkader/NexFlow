import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createSafeNodeResultSummary,
  formatExecutionDuration,
  formatExecutionTimestamp,
  sanitizeExecutionError,
  shortenExecutionId,
} from "./presentation";

describe("execution history presentation", () => {
  it("formats durations from persisted timestamps", () => {
    const startedAt = "2026-07-27T10:00:00.000Z";

    assert.equal(
      formatExecutionDuration(startedAt, "2026-07-27T10:00:00.450Z"),
      "<1s",
    );
    assert.equal(
      formatExecutionDuration(startedAt, "2026-07-27T10:01:05.000Z"),
      "1m 5s",
    );
    assert.equal(
      formatExecutionDuration(startedAt, "2026-07-27T11:02:00.000Z"),
      "1h 2m",
    );
    assert.equal(formatExecutionDuration(null, null), "Not started");
    assert.equal(formatExecutionDuration(startedAt, null), "In progress");
  });

  it("formats timestamps deterministically in UTC", () => {
    assert.equal(
      formatExecutionTimestamp("2026-07-27T10:00:00.000Z"),
      "Jul 27, 2026, 10:00:00 AM UTC",
    );
    assert.equal(formatExecutionTimestamp(null), "Not available");
  });

  it("redacts secrets and provider response bodies from errors", () => {
    const safe = sanitizeExecutionError(
      "HTTP Request node n1 failed. Response body: api_key=gemini-secret Authorization: Bearer private-token",
    );

    assert.equal(safe?.includes("gemini-secret"), false);
    assert.equal(safe?.includes("private-token"), false);
    assert.match(safe ?? "", /Response body omitted/);

    const authorization = sanitizeExecutionError(
      "Authorization: Bearer private-token request failed",
    );
    assert.equal(authorization?.includes("private-token"), false);
  });

  it("returns only allowlisted result metadata", () => {
    const http = createSafeNodeResultSummary("HTTP_REQUIST", {
      statusCode: 200,
      statusText: "OK",
      contentType: "application/json",
      headers: { authorization: "secret" },
      data: { customerEmail: "private@example.com" },
      body: "private",
    });
    const ai = createSafeNodeResultSummary("AI_TEXT_GENERATION", {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      text: "private generated text",
      usage: { inputTokens: 10, outputTokens: 4 },
    });
    const webhook = createSafeNodeResultSummary("googleFormsTrigger", {
      data: { response: { email: "private@example.com" } },
    });

    assert.deepEqual(http, {
      status: 200,
      statusText: "OK",
      contentType: "application/json",
    });
    assert.deepEqual(ai, {
      provider: "google",
      model: "gemini-3.5-flash-lite",
      usage: { inputTokens: 10, outputTokens: 4 },
    });
    assert.equal(webhook, null);
    assert.equal(JSON.stringify([http, ai]).includes("private"), false);
  });

  it("shortens long execution ids without changing short ids", () => {
    assert.equal(shortenExecutionId("short-id"), "short-id");
    assert.equal(shortenExecutionId("execution-1234567890"), "executio…7890");
  });
});
