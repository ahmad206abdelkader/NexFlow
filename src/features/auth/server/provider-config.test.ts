import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import {
  createSocialProviders,
  getSocialProviderAvailability,
} from "./provider-config";

describe("Better Auth social provider configuration", () => {
  it("configures Google with a complete server credential pair", () => {
    const providers = createSocialProviders({
      GOOGLE_CLIENT_ID: "test-google-client",
      GOOGLE_CLIENT_SECRET: "test-google-secret",
    });

    assert.deepEqual(providers.google, {
      clientId: "test-google-client",
      clientSecret: "test-google-secret",
    });
    assert.equal(providers.github, undefined);
  });

  it("omits Google safely when either required value is unavailable", () => {
    assert.equal(
      createSocialProviders({
        GOOGLE_CLIENT_ID: "test-google-client",
      }).google,
      undefined,
    );
    assert.equal(
      createSocialProviders({
        GOOGLE_CLIENT_SECRET: "test-google-secret",
      }).google,
      undefined,
    );
  });

  it("configures GitHub only with its complete credential pair", () => {
    assert.deepEqual(
      getSocialProviderAvailability({
        GITHUB_CLIENT_ID: "test-github-client",
        GITHUB_CLIENT_SECRET: "test-github-secret",
      }),
      { github: true, google: false },
    );

    assert.equal(
      createSocialProviders({
        GITHUB_CLIENT_ID: "test-github-client",
      }).github,
      undefined,
    );
  });

  it("preserves Better Auth account reuse for repeated Google logins", async () => {
    const providers = createSocialProviders({
      GOOGLE_CLIENT_ID: "test-google-client",
      GOOGLE_CLIENT_SECRET: "test-google-secret",
    });
    const schema = await readFile("prisma/schema.prisma", "utf8");

    assert.equal("disableImplicitSignUp" in (providers.google ?? {}), false);
    assert.match(schema, /email\s+String\s+@unique/);
    assert.match(schema, /accounts\s+Account\[\]/);
    assert.match(schema, /providerId\s+String/);
    assert.match(schema, /accountId\s+String/);
  });
});
