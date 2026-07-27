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
import {
  applyNodeChanges,
  type Node,
  type NodeProps,
  ReactFlow,
} from "@xyflow/react";
import { useState } from "react";
import { TRPCProvider } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import type {
  SendTelegramMessageNodeData,
  TelegramTriggerNodeData,
} from "../schema";
import { SendTelegramMessageSettings } from "./send-message-settings";
import { TelegramTriggerSettings } from "./trigger-settings";

Object.defineProperty(globalThis, "DocumentFragment", {
  configurable: true,
  writable: true,
  value: window.DocumentFragment,
});
Object.defineProperties(window.HTMLElement.prototype, {
  hasPointerCapture: {
    configurable: true,
    value: () => false,
  },
  setPointerCapture: {
    configurable: true,
    value: () => undefined,
  },
  releasePointerCapture: {
    configurable: true,
    value: () => undefined,
  },
  scrollIntoView: {
    configurable: true,
    value: () => undefined,
  },
});

afterEach(cleanup);

const credential = {
  id: "telegram-credential",
  name: "Production Telegram",
  provider: "TELEGRAM_BOT",
  createdAt: new Date("2026-07-27T00:00:00.000Z"),
  updatedAt: new Date("2026-07-27T00:00:00.000Z"),
  hasSecret: true,
};

const createClient = () => {
  const link: TRPCLink<AppRouter> =
    () =>
    ({ op }) =>
      observable((observer) => {
        const data =
          op.path === "credentials.getMany"
            ? {
                items: [credential],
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

const renderWithProviders = (children: React.ReactNode) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={createClient()} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>,
  );
  return queryClient;
};

const selectTelegramCredential = async () => {
  const selector = screen.getByRole("combobox", {
    name: "Telegram Credential",
  });
  await waitFor(() =>
    assert.equal(
      screen.queryByText("Saved credentials could not be loaded."),
      null,
    ),
  );
  fireEvent.keyDown(selector, { key: "ArrowDown" });
  const option = await waitFor(() =>
    screen.getByRole("option", { name: "Production Telegram" }),
  );
  fireEvent.click(option);
  await waitFor(() =>
    assert.match(selector.textContent ?? "", /Production Telegram/),
  );
};

describe("Telegram credential settings", () => {
  it("persists the selected Trigger credential ID into node data and restores it", async () => {
    let saved: TelegramTriggerNodeData | undefined;
    let latestNodes: Array<Node<TelegramTriggerNodeData, "triggerTest">> = [];

    const TriggerTest = ({
      id,
      data,
    }: NodeProps<Node<TelegramTriggerNodeData, "triggerTest">>) => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Configure Trigger
          </button>
          <TelegramTriggerSettings
            workflowId="workflow-1"
            nodeId={id}
            data={data}
            open={open}
            onOpenChange={setOpen}
            onSave={async (next) => {
              saved = next;
            }}
          />
        </>
      );
    };
    const Flow = () => {
      const [nodes, setNodes] = useState<
        Array<Node<TelegramTriggerNodeData, "triggerTest">>
      >([
        {
          id: "trigger-1",
          type: "triggerTest",
          position: { x: 0, y: 0 },
          data: { variableName: "telegram", credentialId: null },
        },
      ]);
      latestNodes = nodes;
      return (
        <div style={{ width: 800, height: 600 }}>
          <ReactFlow
            nodes={nodes}
            edges={[]}
            nodeTypes={{ triggerTest: TriggerTest }}
            onNodesChange={(changes) =>
              setNodes((current) => applyNodeChanges(changes, current))
            }
          />
        </div>
      );
    };

    const queryClient = renderWithProviders(<Flow />);
    fireEvent.click(screen.getByText("Configure Trigger"));
    await selectTelegramCredential();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      assert.equal(latestNodes[0]?.data.credentialId, credential.id),
    );
    assert.deepEqual(saved, {
      variableName: "telegram",
      credentialId: credential.id,
    });
    assert.equal(
      Object.keys(latestNodes[0]?.data ?? {}).some((key) =>
        /token|secret/i.test(key),
      ),
      false,
    );

    fireEvent.click(screen.getByText("Configure Trigger"));
    await waitFor(() =>
      assert.match(
        screen.getByRole("combobox", { name: "Telegram Credential" })
          .textContent ?? "",
        /Production Telegram/,
      ),
    );
    queryClient.clear();
  });

  it("persists the selected Send Message credential ID into node data and restores it", async () => {
    let saved: SendTelegramMessageNodeData | undefined;
    let latestNodes: Array<Node<SendTelegramMessageNodeData, "sendTest">> = [];

    const SendTest = ({
      id,
      data,
    }: NodeProps<Node<SendTelegramMessageNodeData, "sendTest">>) => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Configure Send
          </button>
          <SendTelegramMessageSettings
            nodeId={id}
            data={data}
            open={open}
            onOpenChange={setOpen}
            onSave={async (next) => {
              saved = next;
            }}
          />
        </>
      );
    };
    const Flow = () => {
      const [nodes, setNodes] = useState<
        Array<Node<SendTelegramMessageNodeData, "sendTest">>
      >([
        {
          id: "send-1",
          type: "sendTest",
          position: { x: 0, y: 0 },
          data: {
            variableName: "telegramMessage",
            credentialId: null,
            chatId: "123",
            text: "Hello",
            disableNotification: false,
          },
        },
      ]);
      latestNodes = nodes;
      return (
        <div style={{ width: 800, height: 600 }}>
          <ReactFlow
            nodes={nodes}
            edges={[]}
            nodeTypes={{ sendTest: SendTest }}
            onNodesChange={(changes) =>
              setNodes((current) => applyNodeChanges(changes, current))
            }
          />
        </div>
      );
    };

    const queryClient = renderWithProviders(<Flow />);
    fireEvent.click(screen.getByText("Configure Send"));
    await selectTelegramCredential();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      assert.equal(latestNodes[0]?.data.credentialId, credential.id),
    );
    assert.equal(saved?.credentialId, credential.id);
    assert.equal(
      Object.keys(saved ?? {}).some((key) => /token|secret/i.test(key)),
      false,
    );

    fireEvent.click(screen.getByText("Configure Send"));
    await waitFor(() =>
      assert.match(
        screen.getByRole("combobox", { name: "Telegram Credential" })
          .textContent ?? "",
        /Production Telegram/,
      ),
    );
    queryClient.clear();
  });
});
