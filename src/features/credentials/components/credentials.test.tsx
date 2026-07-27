import "@/test/setup-dom";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createTRPCClient, type TRPCLink } from "@trpc/client";
import { observable } from "@trpc/server/observable";
import { CredentialProvider } from "@/generated/prisma";
import { TRPCProvider } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { CredentialItem } from "./credentials";

Object.defineProperty(globalThis, "DocumentFragment", {
  configurable: true,
  writable: true,
  value: window.DocumentFragment,
});

afterEach(cleanup);

const createClient = () => {
  const link: TRPCLink<AppRouter> = () => () =>
    observable(() => () => undefined);
  return createTRPCClient<AppRouter>({ links: [link] });
};

describe("Credentials list", () => {
  it("opens delete confirmation without following the credential link", () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={createClient()} queryClient={queryClient}>
          <CredentialItem
            credential={{
              id: "credential-1",
              name: "Production Gemini",
              provider: CredentialProvider.GEMINI,
              createdAt: new Date("2026-07-27T00:00:00.000Z"),
              updatedAt: new Date("2026-07-27T00:00:00.000Z"),
              hasSecret: true,
            }}
          />
        </TRPCProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Production Gemini" }),
    );

    assert.ok(
      screen.getByRole("alertdialog", { name: "Delete this credential?" }),
    );
    assert.equal(window.location.pathname, "/");
    queryClient.clear();
  });
});
