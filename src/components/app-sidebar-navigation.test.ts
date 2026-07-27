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
      ["Dashboard", "Workflows", "Credentials", "Executions"],
    );
  });

  it("places Settings directly above Billing Portal and keeps Sign out last", () => {
    assert.deepEqual(accountNavigationOrder, [
      "Settings",
      "Billing Portal",
      "Sign out",
    ]);
    assert.equal(
      accountNavigationOrder.indexOf("Settings") + 1,
      accountNavigationOrder.indexOf("Billing Portal"),
    );
  });

  it("marks Settings active only for the Settings route hierarchy", () => {
    assert.equal(isSidebarItemActive("/settings", "/settings"), true);
    assert.equal(isSidebarItemActive("/settings/security", "/settings"), true);
    assert.equal(isSidebarItemActive("/settings-old", "/settings"), false);
    assert.equal(isSidebarItemActive("/dashboard", "/settings"), false);
  });
});
