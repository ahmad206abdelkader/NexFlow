import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getPublicApplicationUrl } from "./public-application-url";

const originalEnvironment = {
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  NODE_ENV: process.env.NODE_ENV,
  VERCEL_URL: process.env.VERCEL_URL,
};

afterEach(() => {
  for (const [name, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
});

describe("public application URL", () => {
  it("prefers the active public development URL", () => {
    process.env.BETTER_AUTH_URL =
      "https://active-tunnel.trycloudflare.com/path";
    assert.equal(
      getPublicApplicationUrl(),
      "https://active-tunnel.trycloudflare.com",
    );
  });
});
