import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getOAuthCallbackErrorMessage,
  getSignUpErrorMessage,
} from "./auth-errors";

describe("authentication error messages", () => {
  it("maps cancelled Google authentication without exposing callback details", () => {
    assert.equal(
      getOAuthCallbackErrorMessage({
        provider: "google",
        error: "access_denied",
      }),
      "Google authentication was cancelled.",
    );
  });

  it("maps unknown providers and duplicate accounts safely", () => {
    assert.equal(
      getOAuthCallbackErrorMessage({
        provider: "unknown",
        error: "private_callback_detail",
      }),
      "Authentication provider is currently unavailable.",
    );
    assert.equal(
      getSignUpErrorMessage({
        code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
        message: "private database detail",
      }),
      "An account with this email already exists.",
    );
  });
});
