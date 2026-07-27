import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { prepareSettingsPage } from "./page-access";

describe("settings page access", () => {
  it("stops before loading settings when authentication redirects", async () => {
    let prefetched = false;

    await assert.rejects(
      prepareSettingsPage({
        requireAuth: async () => {
          throw new Error("NEXT_REDIRECT:/login");
        },
        prefetchSettings: async () => {
          prefetched = true;
        },
      }),
      /NEXT_REDIRECT:\/login/u,
    );
    assert.equal(prefetched, false);
  });

  it("allows an authenticated user and prefetches settings", async () => {
    let prefetched = false;
    const session = {
      user: { id: "user-1" },
      session: { id: "session-1" },
    };

    const result = await prepareSettingsPage({
      requireAuth: async () => session as never,
      prefetchSettings: async () => {
        prefetched = true;
      },
    });

    assert.equal(result, session);
    assert.equal(prefetched, true);
  });
});
