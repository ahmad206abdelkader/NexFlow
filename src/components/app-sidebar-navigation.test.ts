import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  accountNavigationOrder,
  isSidebarItemActive,
  mainNavigationItems,
} from "./app-sidebar-navigation";

describe("app sidebar navigation", () => {
  it("preserves the required main navigation order", () => {
    assert.deepEqual(
      mainNavigationItems.map((item) => item.title),
      ["Dashboard", "Workflows", "Templates", "Credentials", "Executions"],
    );
  });

  it("places Support directly above Sign out and preserves account navigation order", () => {
    assert.deepEqual(accountNavigationOrder, [
      "Settings",
      "Billing Portal",
      "Docs",
      "Support",
      "Sign out",
    ]);
    assert.equal(
      accountNavigationOrder.indexOf("Settings") + 1,
      accountNavigationOrder.indexOf("Billing Portal"),
    );
    assert.equal(
      accountNavigationOrder.indexOf("Support") + 1,
      accountNavigationOrder.indexOf("Sign out"),
    );
  });

  it("marks Settings active only for the Settings route hierarchy", () => {
    assert.equal(isSidebarItemActive("/settings", "/settings"), true);
    assert.equal(isSidebarItemActive("/settings/security", "/settings"), true);
    assert.equal(isSidebarItemActive("/settings-old", "/settings"), false);
    assert.equal(isSidebarItemActive("/dashboard", "/settings"), false);
  });
});
