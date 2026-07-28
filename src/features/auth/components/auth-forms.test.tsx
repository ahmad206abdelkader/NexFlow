import "@/test/setup-dom";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { afterEach, describe, it } from "node:test";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { type AuthActions, createBetterAuthActions } from "./auth-actions";
import { AuthFlowBackground } from "./auth-flow-background";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";

const configuredProviders = { github: true, google: true };

const createActions = (overrides: Partial<AuthActions> = {}): AuthActions => ({
  signInEmail: async () => ({ error: null }),
  signInSocial: async () => ({ error: null }),
  signUpEmail: async () => ({ error: null }),
  ...overrides,
});

afterEach(cleanup);

describe("NexFlow authentication forms", () => {
  it("uses the official Better Auth social action with dashboard redirect", async () => {
    const calls: unknown[] = [];
    const actions = createBetterAuthActions({
      signIn: {
        email: async () => ({ error: null }),
        social: async (input) => {
          calls.push(input);
          return { error: null };
        },
      },
      signUp: {
        email: async () => ({ error: null }),
      },
    });

    render(<LoginForm actions={actions} providers={configuredProviders} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    await waitFor(() => assert.equal(calls.length, 1));
    assert.deepEqual(calls[0], {
      provider: "google",
      callbackURL: "/dashboard",
      errorCallbackURL: "/login?provider=google",
      requestSignUp: false,
    });
  });

  it("prevents repeated Google clicks while Better Auth is redirecting", async () => {
    let finishLogin: ((result: { error: null }) => void) | undefined;
    let callCount = 0;
    const actions = createActions({
      signInSocial: () => {
        callCount += 1;
        return new Promise((resolve) => {
          finishLogin = resolve;
        });
      },
    });

    render(<LoginForm actions={actions} providers={configuredProviders} />);
    const googleButton = screen.getByRole("button", {
      name: "Continue with Google",
    });

    fireEvent.click(googleButton);
    fireEvent.click(googleButton);

    assert.equal(callCount, 1);
    assert.equal(googleButton.getAttribute("aria-busy"), "true");
    assert.equal(googleButton.hasAttribute("disabled"), true);
    assert.ok(screen.getByText("Connecting to Google..."));

    finishLogin?.({ error: null });
  });

  it("shows a safe Google error without rendering raw OAuth details", async () => {
    const actions = createActions({
      signInSocial: async () => ({
        error: {
          code: "private_oauth_code",
          message: "token=private-token-value",
        },
      }),
    });

    render(<LoginForm actions={actions} providers={configuredProviders} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    assert.ok(await screen.findByText("Unable to continue with Google."));
    assert.equal(
      document.body.textContent?.includes("private_oauth_code"),
      false,
    );
    assert.equal(
      document.body.textContent?.includes("private-token-value"),
      false,
    );
  });

  it("supports configured GitHub and disables it safely when unavailable", () => {
    const { rerender } = render(
      <LoginForm
        actions={createActions()}
        providers={{ github: false, google: true }}
      />,
    );

    const unavailable = screen.getByRole("button", {
      name: "GitHub — Not configured",
    });
    assert.equal(unavailable.hasAttribute("disabled"), true);

    rerender(
      <LoginForm
        actions={createActions()}
        providers={{ github: true, google: true }}
      />,
    );
    assert.equal(
      screen
        .getByRole("button", { name: "Continue with GitHub" })
        .hasAttribute("disabled"),
      false,
    );
  });

  it("preserves email and password sign in with a safe failure message", async () => {
    const calls: unknown[] = [];
    const actions = createActions({
      signInEmail: async (input) => {
        calls.push(input);
        return { error: { message: "database details" } };
      },
    });

    render(<LoginForm actions={actions} providers={configuredProviders} />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "member@nexflow.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct-horse" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => assert.equal(calls.length, 1));
    assert.deepEqual(calls[0], {
      email: "member@nexflow.test",
      password: "correct-horse",
      callbackURL: "/dashboard",
    });
    assert.ok(await screen.findByText("Invalid email or password."));
    assert.equal(
      document.body.textContent?.includes("database details"),
      false,
    );
  });

  it("submits name, email, and password without confirmation", async () => {
    const calls: unknown[] = [];
    const actions = createActions({
      signUpEmail: async (input) => {
        calls.push(input);
        return { error: null };
      },
    });

    render(<RegisterForm actions={actions} providers={configuredProviders} />);
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "  Nex Flow  " },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "new@nexflow.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "strong-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "strong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => assert.equal(calls.length, 1));
    assert.deepEqual(calls[0], {
      name: "Nex Flow",
      email: "new@nexflow.test",
      password: "strong-password",
      callbackURL: "/dashboard",
    });
    assert.equal("confirmPassword" in (calls[0] as object), false);
  });

  it("rejects mismatched sign-up passwords before calling Better Auth", async () => {
    let callCount = 0;
    const actions = createActions({
      signUpEmail: async () => {
        callCount += 1;
        return { error: null };
      },
    });

    render(<RegisterForm actions={actions} providers={configuredProviders} />);
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Nex Flow" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "new@nexflow.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "strong-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "different-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    assert.ok(await screen.findByText("Passwords do not match."));
    assert.equal(callCount, 0);
  });

  it("shows a safe duplicate-account error during email sign up", async () => {
    const actions = createActions({
      signUpEmail: async () => ({
        error: {
          code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
          message: "private account record",
        },
      }),
    });

    render(<RegisterForm actions={actions} providers={configuredProviders} />);
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Nex Flow" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "existing@nexflow.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "strong-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "strong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    assert.ok(
      await screen.findByText("An account with this email already exists."),
    );
    assert.equal(
      document.body.textContent?.includes("private account record"),
      false,
    );
  });

  it("uses accessible autocomplete and password visibility controls", () => {
    render(
      <LoginForm actions={createActions()} providers={configuredProviders} />,
    );

    assert.equal(
      screen.getByLabelText("Email").getAttribute("autocomplete"),
      "email",
    );
    const password = screen.getByLabelText("Password");
    assert.equal(password.getAttribute("autocomplete"), "current-password");
    assert.equal(password.getAttribute("type"), "password");

    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    assert.equal(password.getAttribute("type"), "text");
    assert.ok(screen.getByRole("button", { name: "Hide password" }));
  });

  it("keeps the regular form before social actions on both pages", () => {
    for (const form of [
      <LoginForm
        key="login"
        actions={createActions()}
        providers={configuredProviders}
      />,
      <RegisterForm
        key="signup"
        actions={createActions()}
        providers={configuredProviders}
      />,
    ]) {
      const { container, unmount } = render(form);
      const credentials = container.querySelector(
        '[data-auth-section="credentials"]',
      );
      const social = container.querySelector('[data-auth-section="social"]');

      assert.ok(credentials);
      assert.ok(social);
      assert.equal(
        Boolean(
          credentials.compareDocumentPosition(social) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ),
        true,
      );
      unmount();
    }
  });

  it("uses the same NexFlow card system for sign in and sign up", () => {
    const login = render(
      <LoginForm actions={createActions()} providers={configuredProviders} />,
    );
    const loginCardClass = login.container
      .querySelector('[data-auth-card="nexflow"]')
      ?.getAttribute("class");
    login.unmount();

    const signup = render(
      <RegisterForm
        actions={createActions()}
        providers={configuredProviders}
      />,
    );
    const signupCardClass = signup.container
      .querySelector('[data-auth-card="nexflow"]')
      ?.getAttribute("class");

    assert.ok(loginCardClass);
    assert.equal(signupCardClass, loginCardClass);
  });

  it("provides deterministic workflow particles and reduced-motion CSS", async () => {
    const { container } = render(<AuthFlowBackground />);
    const css = await readFile("src/app/globals.css", "utf8");

    assert.equal(container.querySelectorAll("[data-auth-particle]").length, 3);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(css, /\.auth-flow-particle/);
    assert.match(css, /animation: none/);
  });

  it("does not include provider secrets in client auth code or output", async () => {
    const componentFiles = (await readdir("src/features/auth/components"))
      .filter((file) => file.endsWith(".tsx") || file.endsWith(".ts"))
      .filter((file) => !file.endsWith(".test.tsx"));
    const clientSource = (
      await Promise.all(
        componentFiles.map((file) =>
          readFile(`src/features/auth/components/${file}`, "utf8"),
        ),
      )
    ).join("\n");

    render(
      <LoginForm
        actions={createActions()}
        providers={{ github: false, google: true }}
      />,
    );

    assert.equal(clientSource.includes("GOOGLE_CLIENT_SECRET"), false);
    assert.equal(clientSource.includes("GITHUB_CLIENT_SECRET"), false);
    assert.equal(clientSource.includes("NEXT_PUBLIC_"), false);
    assert.equal(
      document.body.textContent?.includes("test-google-secret"),
      false,
    );
  });
});
