import "@/test/setup-dom";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createTRPCClient, type TRPCLink } from "@trpc/client";
import { observable } from "@trpc/server/observable";
import { ReactFlowProvider } from "@xyflow/react";
import { TRPCProvider } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { AiTextGenerationSettings } from "./settings";

Object.defineProperty(globalThis, "DocumentFragment", {
  configurable: true,
  writable: true,
  value: window.DocumentFragment,
});

afterEach(cleanup);

const createClient = () => {
  const link: TRPCLink<AppRouter> =
    () =>
    ({ op }) =>
      observable((observer) => {
        const data =
          op.path === "credentials.getMany"
            ? {
                items: [
                  {
                    id: "credential-1",
                    name: "Production Gemini",
                    provider: "GEMINI",
                    createdAt: new Date("2026-07-27T00:00:00.000Z"),
                    updatedAt: new Date("2026-07-27T00:00:00.000Z"),
                    hasSecret: true,
                  },
                ],
                page: 1,
                pageSize: 100,
                totalCount: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false,
              }
            : null;
        observer.next({ result: { data } });
        observer.complete();
        return () => undefined;
      });
  return createTRPCClient<AppRouter>({ links: [link] });
};

describe("AI Text Generation credential settings", () => {
  it("selects a saved Gemini credential and persists only its id", async () => {
    let saved: Record<string, unknown> | undefined;
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false },
      },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={createClient()} queryClient={queryClient}>
          <ReactFlowProvider>
            <AiTextGenerationSettings
              nodeId="ai-node"
              data={{
                credentialId: "credential-1",
                variableName: "aiText",
                model: "gemini-3.5-flash-lite",
                prompt: "Generate text.",
                systemPrompt: "",
              }}
              open
              onOpenChange={() => undefined}
              onSave={async (data) => {
                saved = data;
              }}
            />
          </ReactFlowProvider>
        </TRPCProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => assert.ok(screen.getByText("Production Gemini")));
    assert.ok(screen.getByRole("link", { name: "Manage credentials" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => assert.ok(saved));
    assert.equal(saved?.credentialId, "credential-1");
    assert.equal(
      Object.keys(saved ?? {}).some((key) => /secret|api.?key/i.test(key)),
      false,
    );
    queryClient.clear();
  });
});
