import "@/test/setup-dom";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PasswordInput } from "./password-input";
import { SettingsError, SettingsLoading } from "./settings";

afterEach(cleanup);

describe("settings UI states", () => {
  it("renders a stable loading skeleton for tabs and content", () => {
    const { container } = render(<SettingsLoading />);

    assert.equal(
      container.querySelectorAll('[data-slot="skeleton"]').length >= 8,
      true,
    );
  });

  it("renders a safe error with a retry action", () => {
    render(<SettingsError />);

    assert.ok(screen.getByText("Unable to load Settings"));
    assert.ok(screen.getByRole("button", { name: "Retry" }));
    assert.equal(document.body.textContent?.includes("stack"), false);
  });

  it("provides an accessible password visibility control", () => {
    render(
      <label htmlFor="test-password">
        Password
        <PasswordInput
          id="test-password"
          aria-label="test password"
          defaultValue="private-value"
        />
      </label>,
    );

    const input = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", {
      name: "Show test password",
    });
    assert.equal(input.getAttribute("type"), "password");
    fireEvent.click(toggle);
    assert.equal(input.getAttribute("type"), "text");
    assert.ok(
      screen.getByRole("button", {
        name: "Hide test password",
      }),
    );
  });
});
