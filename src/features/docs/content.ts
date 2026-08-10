export type DocCalloutTone = "note" | "tip" | "warning" | "coming-soon";

export type DocBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "code"; code: string; language?: string }
  | {
      type: "callout";
      tone: DocCalloutTone;
      title?: string;
      text: string;
    }
  | { type: DocCalloutTone; title?: string; text: string }
  | { type: "flow"; steps: string[] }
  | { type: "table"; columns: string[]; rows: string[][] }
  | { type: "cards"; items: Array<{ title: string; text: string }> };

export type DocSection = {
  id: string;
  title: string;
  blocks: DocBlock[];
};

export type DocArticle = {
  slug: string;
  title: string;
  description: string;
  group: string;
  keywords: string[];
  sections: DocSection[];
};

export const docsArticles: DocArticle[] = [
  {
    slug: "welcome",
    title: "Welcome to NexFlow",
    description:
      "Learn what NexFlow is, why workflow automation matters, and the concepts you need to get started.",
    group: "Getting Started",
    keywords: ["introduction", "automation", "concepts", "glossary"],
    sections: [
      {
        id: "what-is-nexflow",
        title: "What is NexFlow?",
        blocks: [
          {
            type: "paragraph",
            text: "NexFlow is a visual workflow automation platform. You build a workflow by placing nodes on a canvas and connecting them. A trigger starts the workflow, and action nodes perform work such as generating text, calling an HTTP API, or sending a message.",
          },
          {
            type: "paragraph",
            text: "NexFlow exists to make repeatable, multi-service processes visible and manageable. Instead of writing a custom program for every handoff, you describe the sequence once and let NexFlow run it consistently.",
          },
          { type: "flow", steps: ["Trigger", "Action", "Action", "Result"] },
        ],
      },
      {
        id: "how-automation-works",
        title: "How workflow automation works",
        blocks: [
          {
            type: "paragraph",
            text: "A workflow is a directed path through connected nodes. When its trigger receives an event—or when you press `Execute workflow` for a Manual Trigger—NexFlow queues an execution. Connected nodes run in dependency order. A later node can use the output of an earlier connected node through a template expression.",
          },
          {
            type: "callout",
            tone: "note",
            title: "One trigger per workflow",
            text: "The current editor and save validation allow at most one trigger. The trigger must be first and cannot have an incoming connection.",
          },
        ],
      },
      {
        id: "core-concepts",
        title: "Core concepts",
        blocks: [
          {
            type: "table",
            columns: ["Term", "Meaning"],
            rows: [
              [
                "Workflow",
                "The saved automation: its nodes, connections, and configuration.",
              ],
              [
                "Trigger",
                "The single starting node, such as a manual click, Telegram message, Discord command, or Google Form response.",
              ],
              [
                "Action",
                "A node that performs work after the trigger, such as AI generation or sending a message.",
              ],
              ["Node", "One step on the workflow canvas."],
              [
                "Connection",
                "A line that determines which node can run after another and which results are upstream.",
              ],
              [
                "Credential",
                "An encrypted secret or provider credential owned by your account and selected by a node.",
              ],
              [
                "Execution",
                "One durable run of a workflow, with status, timestamps, node history, and safe error details.",
              ],
              [
                "Variable",
                "A unique name assigned to a node output, such as `aiText` or `telegram`.",
              ],
              [
                "Template",
                "A `{{variable.path}}` expression resolved before a later node runs.",
              ],
              [
                "Webhook",
                "A public HTTPS endpoint that an external service calls to start a workflow.",
              ],
            ],
          },
        ],
      },
      {
        id: "create-an-account",
        title: "Create your account",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Open `Sign Up` and enter your name, email address, and a password of 8–128 characters.",
              "Alternatively, use Google or GitHub when that provider is configured. An unavailable provider appears disabled and marked `Not configured`.",
              "After successful registration, NexFlow signs you in and opens the Dashboard.",
            ],
          },
          {
            type: "tip",
            text: "You can read this documentation without an account. Application pages such as Dashboard, Workflows, Credentials, Executions, and Settings require sign-in.",
          } as DocBlock,
        ],
      },
    ],
  },
  {
    slug: "about",
    title: "About NexFlow",
    description:
      "A visual automation platform for connecting events, data, external services, and AI.",
    group: "Getting Started",
    keywords: ["overview", "asynchronous", "visual", "use cases"],
    sections: [
      {
        id: "why-nexflow",
        title: "Why NexFlow exists",
        blocks: [
          {
            type: "paragraph",
            text: "Many useful processes cross service boundaries: receive a message, transform its content, call an API, and deliver a response. NexFlow turns that process into a canvas that a team can inspect, save, and troubleshoot without hiding the sequence in an ad-hoc script.",
          },
          {
            type: "cards",
            items: [
              {
                title: "Events start work",
                text: "Manual clicks, webhooks, messages, and form submissions can act as triggers.",
              },
              {
                title: "Actions transform or deliver",
                text: "Gemini can generate text, HTTP Request can call a public API, and messaging actions can deliver results.",
              },
              {
                title: "Runs are durable",
                text: "Workflow and node states are persisted and processed asynchronously through the execution system.",
              },
            ],
          },
        ],
      },
      {
        id: "telegram-example",
        title: "Telegram assistant example",
        blocks: [
          {
            type: "flow",
            steps: [
              "Telegram message",
              "Telegram Trigger",
              "AI Text Generation (Gemini)",
              "Send Telegram Message",
            ],
          },
          {
            type: "paragraph",
            text: "The Telegram trigger exposes the incoming message as `telegram`. Gemini reads `{{telegram.message.text}}`. The send action returns the generated `{{aiText.text}}` to `{{telegram.message.chat.id}}`.",
          },
        ],
      },
      {
        id: "discord-example",
        title: "Discord command example",
        blocks: [
          {
            type: "flow",
            steps: [
              "Discord `/ask`",
              "Discord Trigger",
              "AI Text Generation (Gemini)",
              "Send Discord Reply",
            ],
          },
          {
            type: "paragraph",
            text: "Discord sends an HTTP Interaction. NexFlow verifies the request, acknowledges it, queues the workflow, and the reply action replaces the deferred response with `{{aiText.text}}`.",
          },
          {
            type: "warning",
            title: "Current Discord setup limitation",
            text: "The server implementation supports HTTP Interactions, but the current Discord Trigger panel does not display its generated endpoint URL and says endpoint connection is a later phase. See the Discord guide before planning a self-service production setup.",
          } as DocBlock,
        ],
      },
    ],
  },
  {
    slug: "quick-start",
    title: "Quick Start",
    description: "Create, connect, save, and run your first NexFlow workflow.",
    group: "Getting Started",
    keywords: ["first workflow", "manual trigger", "canvas", "save", "execute"],
    sections: [
      {
        id: "create-workflow",
        title: "1. Create a workflow",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Sign in and open `Workflows` from the application sidebar.",
              "Select `New workflow`. NexFlow creates a workflow with a generated three-word name and opens the editor.",
              "Select the workflow name in the breadcrumb to rename it. Press Enter or click away to save the name; press Escape to cancel the edit.",
            ],
          },
        ],
      },
      {
        id: "add-and-connect",
        title: "2. Add and connect nodes",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Use the `+` button in the canvas top-right and choose `Trigger manually`.",
              "Open the selector again and add an action, such as HTTP Request.",
              "Drag from the trigger's output handle to the action's input handle. The connection establishes execution order and upstream data availability.",
              "Select a node to reveal its configure and delete toolbar. Configure required fields, then save the node panel.",
            ],
          },
        ],
      },
      {
        id: "save-and-run",
        title: "3. Save and run",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Select `Save` in the editor header to persist nodes and connections.",
              "For a Manual Trigger workflow, select `Execute workflow`. NexFlow saves the current graph first, queues the run, and displays live node status on the canvas.",
              "Open `Executions` to inspect status, duration, errors, and each durable node step.",
            ],
          },
          {
            type: "callout",
            tone: "warning",
            title: "Execute is manual-trigger-only",
            text: "The editor button requires exactly one Manual Trigger. Telegram, Discord, and Google Forms workflows start from their external webhook event instead.",
          },
        ],
      },
    ],
  },
  {
    slug: "dashboard",
    title: "Dashboard",
    description:
      "Monitor workflow totals, execution health, trends, and recent activity.",
    group: "Using NexFlow",
    keywords: ["metrics", "charts", "recent workflows", "recent executions"],
    sections: [
      {
        id: "summary-cards",
        title: "Summary cards",
        blocks: [
          {
            type: "table",
            columns: ["Card", "What it shows"],
            rows: [
              [
                "Total Workflows",
                "The number of workflows owned by your account.",
              ],
              ["Total Executions", "All recorded workflow runs."],
              [
                "Successful Executions",
                "Successful runs and the calculated success rate.",
              ],
              [
                "Failed Executions",
                "Runs that ended in failure and may need attention.",
              ],
            ],
          },
          {
            type: "paragraph",
            text: "The summary cards report totals; they are not navigation buttons.",
          },
        ],
      },
      {
        id: "charts",
        title: "Execution charts",
        blocks: [
          {
            type: "list",
            items: [
              "`Executions over time` is a line chart of daily execution volume for the last seven days.",
              "`Execution status` is a horizontal bar chart grouping all executions into Pending, Running, Success, and Failed.",
              "Hover or use the chart's accessible interaction to inspect values.",
            ],
          },
        ],
      },
      {
        id: "recent-activity",
        title: "Recent activity",
        blocks: [
          {
            type: "paragraph",
            text: "Recent Executions shows the latest runs with workflow name, status, start time, duration, and a short error for failed runs. Select a row for execution details, or `View all executions` for the complete list.",
          },
          {
            type: "paragraph",
            text: "Recent Workflows shows recently updated workflows, node count, updated time, and the stored Active/Inactive state. Select a row to open its editor, or `View all workflows` for the full list.",
          },
          {
            type: "note",
            title: "Empty dashboard",
            text: "When there are no workflows or executions, the Dashboard offers `Create workflow`, which opens the Workflows screen. The current application has no UI control for changing a workflow's active state; new workflows are active by default.",
          } as DocBlock,
        ],
      },
    ],
  },
  {
    slug: "workflows",
    title: "Workflows and the Editor",
    description:
      "Create, manage, connect, configure, save, execute, and delete workflows.",
    group: "Using NexFlow",
    keywords: [
      "canvas",
      "nodes",
      "connections",
      "zoom",
      "minimap",
      "delete",
      "execution order",
    ],
    sections: [
      {
        id: "workflow-list",
        title: "Workflow list",
        blocks: [
          {
            type: "list",
            items: [
              "`New workflow` creates a workflow and opens it. Creation is subscription-gated by the current server procedure; plan-limit errors open the upgrade experience.",
              "`Search workflows` filters by workflow name. Previous and Next move between result pages.",
              "Selecting a workflow card opens the editor. Each card shows created and updated relative times.",
              "The three-dot menu offers `Delete`. Deletion currently happens immediately from the list; the workflow and related records are removed by database relations.",
            ],
          },
        ],
      },
      {
        id: "editor-header",
        title: "Editor header",
        blocks: [
          {
            type: "table",
            columns: ["Control", "Behavior"],
            rows: [
              ["Sidebar button", "Collapses or opens the application sidebar."],
              ["Workflows breadcrumb", "Returns to the workflow list."],
              [
                "Workflow name",
                "Click to edit; Enter or blur saves, Escape cancels.",
              ],
              [
                "Execute workflow",
                "Saves and queues a workflow with exactly one Manual Trigger. Disabled while a run or save is active.",
              ],
              [
                "Save",
                "Persists the current nodes, positions, settings, and connections. Disabled while saving or while the local execution is running.",
              ],
            ],
          },
        ],
      },
      {
        id: "canvas-controls",
        title: "Workflow canvas controls",
        blocks: [
          {
            type: "table",
            columns: ["Control", "What it does"],
            rows: [
              ["Top-right `+`", "Opens the node selector."],
              ["Zoom in / zoom out", "Changes the canvas scale."],
              [
                "Fit view",
                "Frames the current workflow graph in the viewport.",
              ],
              [
                "Interaction toggle",
                "Locks or unlocks canvas interaction using the standard React Flow control.",
              ],
              ["Minimap", "Shows a small overview of node positions."],
              [
                "Node handles",
                "Drag from an output handle to another node's input handle to create a connection.",
              ],
              [
                "Node toolbar",
                "Select a node to reveal Configure and Delete when that node supports settings.",
              ],
            ],
          },
          {
            type: "paragraph",
            text: "You can drag nodes to rearrange them. Deleting a node asks for confirmation and also removes every connection to and from it. Connections can be selected and removed using React Flow's standard keyboard behavior.",
          },
        ],
      },
      {
        id: "adding-nodes",
        title: "Adding and configuring nodes",
        blocks: [
          {
            type: "paragraph",
            text: "The selector lists triggers and actions. Choosing the first trigger replaces the temporary initial node. A second trigger is rejected with `Only one trigger is allowed per workflow`. Open a node's settings from its gear button or by double-clicking nodes that support that interaction, complete required fields, and use the panel's Save button.",
          },
          {
            type: "coming-soon",
            title: "Visible but disabled",
            text: "OpenAI Text Generation and Claude Text Generation are selector placeholders. They have no workflow node type and cannot be added, saved, or executed.",
          } as DocBlock,
        ],
      },
      {
        id: "saving-and-activation",
        title: "Saving and activation",
        blocks: [
          {
            type: "paragraph",
            text: "Save validates node types, settings, unique variable names, credential ownership, trigger placement, connection integrity, and the Discord Reply requirement. Webhook configurations associated with removed or changed trigger nodes may be disabled during save.",
          },
          {
            type: "warning",
            title: "No activation control",
            text: "Workflows have a stored active state and are created active, but the current Workflows and editor UI do not provide an activate/deactivate switch. Do not look for a toggle in the editor.",
          },
        ],
      },
      {
        id: "execution-order",
        title: "Execution order",
        blocks: [
          {
            type: "paragraph",
            text: "NexFlow starts at the one trigger and executes only nodes reachable through connections. Dependencies are ordered topologically. A node runs after its connected upstream dependencies succeed. Cycles, self-connections, missing endpoints, or duplicate connections are rejected during execution or save validation.",
          },
          {
            type: "tip",
            text: "A template variable is available only when its producing node is an upstream ancestor. Merely placing a node to the left on the canvas does not make its result available; connect it into the path.",
          } as DocBlock,
        ],
      },
    ],
  },
  {
    slug: "node-reference",
    title: "Node Reference",
    description:
      "A concise reference for every node currently visible in NexFlow.",
    group: "Nodes",
    keywords: [
      "trigger nodes",
      "action nodes",
      "manual",
      "outputs",
      "limitations",
    ],
    sections: [
      {
        id: "trigger-vs-action",
        title: "Trigger nodes vs action nodes",
        blocks: [
          {
            type: "paragraph",
            text: "A Trigger starts one execution and must be the first node. An Action runs after the trigger and can consume results from connected upstream nodes. Each workflow supports one trigger and any number of connected actions.",
          },
        ],
      },
      {
        id: "triggers",
        title: "Current trigger nodes",
        blocks: [
          {
            type: "table",
            columns: ["Node", "Use", "Primary output"],
            rows: [
              [
                "Manual Trigger",
                "Start from the editor's Execute workflow button.",
                "`{ triggerNodeId, status: 'triggered' }`; no configurable variable name.",
              ],
              [
                "Telegram Trigger",
                "Start when the connected bot receives a non-bot text message.",
                "`telegram.message`, including text, chat, sender, date, and update ID.",
              ],
              [
                "Discord Trigger",
                "Start from the configured HTTP slash command with a required `message` option.",
                "`discord.command`, `discord.context`, and `discord.user`.",
              ],
              [
                "Google Forms Trigger",
                "Start from an installed Apps Script form-submit webhook.",
                "`googleForm.data` containing form and response data.",
              ],
            ],
          },
        ],
      },
      {
        id: "actions",
        title: "Current action nodes",
        blocks: [
          {
            type: "table",
            columns: ["Node", "Use", "Primary output"],
            rows: [
              [
                "AI Text Generation",
                "Generate text with Google Gemini.",
                "`aiText.text`, plus provider, model, usage, and finish reason.",
              ],
              [
                "Send Telegram Message",
                "Send plain text through an owned Telegram bot.",
                "Message ID, chat ID, date, sent text, and chunk count.",
              ],
              [
                "Send Discord Reply",
                "Replace the deferred response from the Discord Trigger.",
                "Responded status, message ID when returned, text, and response timestamp.",
              ],
              [
                "HTTP Request",
                "Call a public HTTP or HTTPS endpoint.",
                "Status, status text, headers, content type, parsed JSON `data`, or plain-text `body`.",
              ],
            ],
          },
        ],
      },
      {
        id: "manual-trigger",
        title: "Manual Trigger",
        blocks: [
          {
            type: "paragraph",
            text: "Use Manual Trigger while building or when a workflow should run only on demand. It has no settings panel. Connect it to the first action, save, then press `Execute workflow`. The button refuses workflows without exactly one Manual Trigger.",
          },
          {
            type: "callout",
            tone: "note",
            text: "Manual Trigger output is recorded for execution history, but it has no variable name in the UI and therefore is not intended as a template source.",
          },
        ],
      },
      {
        id: "node-limitations",
        title: "Important node limitations",
        blocks: [
          {
            type: "list",
            items: [
              "Send Discord Reply is valid only in a workflow whose trigger is Discord Trigger.",
              "Telegram Trigger processes text messages and ignores messages without text and messages sent by bots.",
              "Send Telegram Message sends plain text; messages longer than Telegram's 4,096-character limit are split and sent in order.",
              "HTTP Request accepts public HTTP/HTTPS destinations only and blocks local and private-network addresses.",
              "Google Forms relies on the generated Apps Script and its webhook secret; it is not a native Google OAuth connection.",
            ],
          },
        ],
      },
      {
        id: "future-nodes",
        title: "Future work nodes",
        blocks: [
          {
            type: "callout",
            tone: "coming-soon",
            title: "OpenAI and Claude",
            text: "OpenAI Text Generation and Claude Text Generation are disabled catalog entries marked Coming Soon. The current repository contains no node type, settings, credential provider, executor, or API integration for either placeholder.",
          },
        ],
      },
    ],
  },
  {
    slug: "variables",
    title: "Variables and Templates",
    description:
      "Pass structured data from earlier nodes into later node settings.",
    group: "Using NexFlow",
    keywords: [
      "template syntax",
      "dot path",
      "upstream",
      "variable name",
      "data mapping",
    ],
    sections: [
      {
        id: "template-basics",
        title: "Template basics",
        blocks: [
          {
            type: "paragraph",
            text: "Most configurable nodes have a Variable Name. NexFlow stores a successful node's output under that name. A later connected node reads a value with `{{variableName.property.path}}`. Names must start with a letter or underscore and contain only letters, numbers, and underscores; every variable name in one workflow must be unique.",
          },
          {
            type: "code",
            language: "text",
            code: "{{telegram.message.text}}\n{{telegram.message.chat.id}}\n{{discord.command.options.message}}\n{{aiText.text}}\n{{googleForm.data.response.answers.Email}}\n{{myApiCall.data.id}}",
          },
        ],
      },
      {
        id: "how-data-moves",
        title: "How data moves",
        blocks: [
          {
            type: "flow",
            steps: [
              "Discord Trigger (`discord`)",
              "`{{discord.command.options.message}}`",
              "AI Text Generation (`aiText`)",
              "`{{aiText.text}}`",
              "Send Discord Reply",
            ],
          },
          {
            type: "paragraph",
            text: "Connections define ancestry. When AI Text Generation runs, it can see connected ancestors such as the Discord Trigger. When Discord Reply runs, it can see both the trigger and the connected AI node. A disconnected node or a node in a later branch is not available.",
          },
        ],
      },
      {
        id: "whole-and-interpolated-values",
        title: "Whole values and interpolation",
        blocks: [
          {
            type: "paragraph",
            text: "If the entire field is one expression, NexFlow preserves the resolved JSON type. Inside surrounding text, strings are inserted directly and other JSON values are serialized. Templates also work recursively inside HTTP JSON bodies.",
          },
          {
            type: "code",
            language: "json",
            code: '{\n  "message": "Summary: {{aiText.text}}",\n  "source": {{myApiCall.data}}\n}',
          },
        ],
      },
      {
        id: "template-errors",
        title: "Common template errors",
        blocks: [
          {
            type: "table",
            columns: ["Problem", "How to fix it"],
            rows: [
              [
                "Variable does not exist",
                "Check spelling and the producing node's Variable Name.",
              ],
              [
                "Variable is not available",
                "Connect the producing node so it executes earlier in this node's upstream path.",
              ],
              [
                "Property path does not exist",
                "Inspect the documented output structure and correct the dot path.",
              ],
              [
                "Expression is malformed",
                "Use balanced braces and a path such as `{{name.data.value}}`.",
              ],
              [
                "Forbidden property",
                "Paths cannot access `__proto__`, `prototype`, or `constructor`.",
              ],
              [
                "Duplicate variable name",
                "Give every configured node a unique Variable Name.",
              ],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "credentials",
    title: "Credentials",
    description:
      "Securely store provider secrets and connect them to workflow nodes.",
    group: "Account",
    keywords: [
      "api key",
      "bot token",
      "encrypted",
      "gemini",
      "telegram",
      "discord",
    ],
    sections: [
      {
        id: "what-is-a-credential",
        title: "What is a credential?",
        blocks: [
          {
            type: "paragraph",
            text: "A credential is an account-owned provider secret or credential bundle. NexFlow encrypts it before storage and returns only safe metadata to the UI. Workflow nodes save a credential ID, not the secret value.",
          },
          {
            type: "callout",
            tone: "warning",
            title: "Keep secrets private",
            text: "Never share API keys, bot tokens, OAuth client secrets, Discord interaction tokens, or NexFlow's credential-encryption key. Do not paste provider secrets into workflow text fields or documentation.",
          },
        ],
      },
      {
        id: "supported-providers",
        title: "Supported credential providers",
        blocks: [
          {
            type: "table",
            columns: ["Provider", "Required values", "Used by"],
            rows: [
              ["Google Gemini", "Gemini API Key", "AI Text Generation"],
              [
                "Telegram Bot",
                "Telegram Bot Token",
                "Telegram Trigger and Send Telegram Message",
              ],
              [
                "Discord App",
                "Application ID and 64-character hexadecimal Public Key",
                "Discord Trigger and signature verification",
              ],
            ],
          },
          {
            type: "note",
            text: "There are no OpenAI or Anthropic credential providers in the current UI or schema.",
          } as DocBlock,
        ],
      },
      {
        id: "create-and-assign",
        title: "Create and assign a credential",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Open `Credentials` and select `Add Credential`.",
              "Enter a descriptive name and choose a provider.",
              "For Gemini or Telegram, enter the API key or bot token. For Discord, enter the Application ID and Public Key from Discord Developer Portal; no bot token is used.",
              "Select `Save credential`. The secret cannot be displayed again.",
              "Open a compatible node, choose the named credential, and save the node and workflow.",
            ],
          },
        ],
      },
      {
        id: "manage-credentials",
        title: "Update and delete credentials",
        blocks: [
          {
            type: "paragraph",
            text: "The Credentials screen supports name search, pagination, provider badges, and relative updated times. Select a row to edit its name or replace its secret. Leave replacement fields blank to keep the stored secret. Existing secret values are never returned to the browser.",
          },
          {
            type: "warning",
            text: "Deleting a credential cannot be undone. Nodes that still reference its ID will fail because the selected credential is unavailable; provider webhook records related by the credential may also be removed or become unusable.",
          } as DocBlock,
        ],
      },
      {
        id: "missing-credential",
        title: "When a credential is missing",
        blocks: [
          {
            type: "paragraph",
            text: "A missing, deleted, wrong-provider, or other-user credential is treated as unavailable. NexFlow checks ownership and provider type when saving applicable nodes and again when executing. Reopen the node, select an owned credential of the expected provider, save, and retry with a new execution.",
          },
        ],
      },
    ],
  },
  {
    slug: "gemini",
    title: "Gemini AI Text Generation",
    description: "Configure the current AI node, powered by Google Gemini.",
    group: "Nodes",
    keywords: ["AI", "prompt", "system instructions", "model", "aiText"],
    sections: [
      {
        id: "fields",
        title: "Node settings",
        blocks: [
          {
            type: "table",
            columns: ["Setting", "Purpose"],
            rows: [
              [
                "Credential",
                "Choose a saved Google Gemini credential, or `Server environment key` when the deployment provides one.",
              ],
              ["Variable Name", "Names this node's result. Default: `aiText`."],
              [
                "Gemini Model",
                "Chooses one model from the current repository model list.",
              ],
              [
                "System Instructions",
                "Optional overall guidance for tone, role, and constraints.",
              ],
              [
                "Prompt",
                "Required task/input. Templates are resolved before the provider call.",
              ],
            ],
          },
        ],
      },
      {
        id: "models",
        title: "Available models",
        blocks: [
          {
            type: "list",
            items: [
              "Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) — current default",
              "Gemini 3.6 Flash (`gemini-3.6-flash`)",
              "Gemini 3.5 Flash (`gemini-3.5-flash`)",
            ],
          },
          {
            type: "note",
            text: "This list reflects the current repository. If Gemini rejects a model as unavailable, reopen the node and choose another listed model.",
          } as DocBlock,
        ],
      },
      {
        id: "prompt-example",
        title: "System instructions vs prompt",
        blocks: [
          {
            type: "paragraph",
            text: "System Instructions describe how the model should behave. Prompt describes the specific work for this execution and often includes upstream data.",
          },
          {
            type: "code",
            language: "text",
            code: "System Instructions:\nYou are a concise and helpful assistant.\n\nPrompt:\n{{discord.command.options.message}}\n\nUse later:\n{{aiText.text}}",
          },
        ],
      },
      {
        id: "output",
        title: "Output",
        blocks: [
          {
            type: "code",
            language: "json",
            code: '{\n  "text": "Generated response",\n  "provider": "google",\n  "model": "gemini-3.5-flash-lite",\n  "usage": {\n    "inputTokens": 12,\n    "outputTokens": 24,\n    "totalTokens": 36\n  },\n  "finishReason": "stop"\n}',
          },
          {
            type: "paragraph",
            text: "The common downstream template is `{{aiText.text}}`. Execution details deliberately show only safe provider/model/usage metadata, not generated text.",
          },
        ],
      },
      {
        id: "examples",
        title: "Example workflows",
        blocks: [
          {
            type: "flow",
            steps: ["Discord Trigger", "Gemini", "Send Discord Reply"],
          },
          {
            type: "flow",
            steps: ["Telegram Trigger", "Gemini", "Send Telegram Message"],
          },
          {
            type: "flow",
            steps: [
              "Google Forms Trigger",
              "Gemini",
              "Send Telegram Message or HTTP Request",
            ],
          },
        ],
      },
      {
        id: "ai-errors",
        title: "Common AI errors",
        blocks: [
          {
            type: "table",
            columns: ["Message", "Action"],
            rows: [
              [
                "Prompt is required",
                "Enter a non-empty prompt and save the node.",
              ],
              [
                "Selected Gemini credential is unavailable",
                "Choose an existing owned Gemini credential, or verify the deployment's server key option.",
              ],
              [
                "Credential encryption is not configured",
                "The deployment administrator must configure credential encryption; users cannot fix this in the node.",
              ],
              [
                "Gemini rejected the selected API key",
                "Replace or correct the Gemini credential.",
              ],
              [
                "Gemini quota exceeded",
                "Retry later or review the key's Google plan and billing.",
              ],
              [
                "Selected Gemini model is unavailable",
                "Choose a current model from the node settings.",
              ],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "telegram",
    title: "Telegram Integration",
    description:
      "Receive Telegram text messages and send plain-text bot responses.",
    group: "Integrations",
    keywords: [
      "botfather",
      "bot token",
      "webhook",
      "chat id",
      "update webhook",
    ],
    sections: [
      {
        id: "architecture",
        title: "How Telegram works in NexFlow",
        blocks: [
          {
            type: "flow",
            steps: [
              "Telegram text message",
              "Telegram Trigger",
              "Connected actions",
              "Send Telegram Message",
            ],
          },
          {
            type: "paragraph",
            text: "Telegram sends updates to a NexFlow public HTTPS webhook. NexFlow accepts text messages from users, queues an asynchronous execution, and exposes normalized message data. Messages without text and messages from bots are ignored.",
          },
        ],
      },
      {
        id: "credential",
        title: "Create a Telegram Bot credential",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Create a bot with `@BotFather` in Telegram and obtain its bot token.",
              "In NexFlow, open Credentials, select Add Credential, choose Telegram Bot, enter a name and the token, then save.",
              "Never share the token. NexFlow encrypts it and will not display it after saving.",
            ],
          },
        ],
      },
      {
        id: "trigger-setup",
        title: "Configure Telegram Trigger",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Add Telegram Trigger and set a unique Variable Name (default `telegram`).",
              "Choose the Telegram credential and save the node, then save the workflow.",
              "Reopen settings and select `Connect Webhook`. NexFlow validates the bot, generates an HTTPS route, registers it with Telegram, and displays connection status and bot username.",
              "Use `Copy URL`, `Refresh Status`, `Update Webhook`, or `Disconnect` as needed. Refresh shows pending updates, last received time, and Telegram's last webhook error when available.",
            ],
          },
          {
            type: "warning",
            title: "Public HTTPS is required",
            text: "Telegram webhook connection rejects localhost and non-HTTPS application URLs. In local development, the UI instructs the operator to start the project's public development command. Quick Tunnel hostnames are temporary; select Update Webhook whenever the public URL changes.",
          },
        ],
      },
      {
        id: "trigger-variables",
        title: "Telegram variables",
        blocks: [
          {
            type: "code",
            language: "text",
            code: "{{telegram.updateId}}\n{{telegram.message.id}}\n{{telegram.message.text}}\n{{telegram.message.date}}\n{{telegram.message.chat.id}}\n{{telegram.message.chat.type}}\n{{telegram.message.chat.username}}\n{{telegram.message.from.username}}",
          },
          {
            type: "paragraph",
            text: "Optional chat and sender fields can be null. Chat and user IDs are normalized as strings for reliable templating.",
          },
        ],
      },
      {
        id: "send-message",
        title: "Configure Send Telegram Message",
        blocks: [
          {
            type: "table",
            columns: ["Setting", "Behavior"],
            rows: [
              [
                "Variable Name",
                "Names the send result; default `telegramMessage`.",
              ],
              ["Telegram Credential", "Required owned bot credential."],
              [
                "Chat ID",
                "Recipient chat. Common value: `{{telegram.message.chat.id}}`.",
              ],
              [
                "Message",
                "Plain text; templates such as `{{aiText.text}}` are supported.",
              ],
              [
                "Disable Notification",
                "Requests a silent Telegram notification.",
              ],
            ],
          },
          {
            type: "paragraph",
            text: "Long text is split at sensible whitespace near Telegram's 4,096-character limit and sent sequentially. Output includes message ID, chat ID, date, complete source text, and chunk count.",
          },
        ],
      },
      {
        id: "telegram-troubleshooting",
        title: "Telegram troubleshooting",
        blocks: [
          {
            type: "table",
            columns: ["Problem", "How to fix it"],
            rows: [
              [
                "Credential is required/unavailable",
                "Select a saved Telegram Bot credential and save both node and workflow.",
              ],
              [
                "Webhook not configured",
                "Save the trigger first, then Connect Webhook.",
              ],
              [
                "Bot stopped after a restart",
                "Open the trigger and Update Webhook to the current public HTTPS URL.",
              ],
              [
                "Disconnected or pending updates",
                "Refresh Status, review Telegram's last error, then Update Webhook if necessary.",
              ],
              [
                "Bot receives but does not respond",
                "Check Executions, node connections, Chat ID, Message template, and the send credential.",
              ],
              [
                "No execution for a message",
                "Send a non-empty text message from a user; non-text updates and bot-authored messages are ignored.",
              ],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "discord",
    title: "Discord Integration",
    description:
      "Understand NexFlow's current Discord HTTP Interactions implementation and its setup limitations.",
    group: "Integrations",
    keywords: [
      "slash command",
      "application id",
      "public key",
      "HTTP interactions",
      "deferred reply",
    ],
    sections: [
      {
        id: "architecture",
        title: "How Discord works",
        blocks: [
          {
            type: "flow",
            steps: [
              "Discord `/ask message:Hello`",
              "Signed HTTP Interaction",
              "NexFlow acknowledgement",
              "Asynchronous workflow",
              "Send Discord Reply",
            ],
          },
          {
            type: "paragraph",
            text: "The current integration uses Discord HTTP Interactions, not a persistent Gateway connection and not a bot token. NexFlow verifies Discord's Ed25519 signature using the saved Public Key, validates the configured command, immediately returns Discord's deferred acknowledgement, and queues the workflow. The reply action later replaces the original deferred response.",
          },
          {
            type: "note",
            text: "Discord requires a fast initial acknowledgement. NexFlow returns that acknowledgement before its asynchronous node execution finishes. The interaction token is encrypted and used only to deliver the final reply within Discord's allowed lifetime.",
          } as DocBlock,
        ],
      },
      {
        id: "create-credential",
        title: "Create a Discord App credential",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Create or open an application in Discord Developer Portal.",
              "Copy its Application ID and Public Key from the application's General Information area.",
              "In NexFlow Credentials, add a Discord App credential with a descriptive name, Application ID, and Public Key.",
              "Do not enter a bot token. This integration does not use one.",
            ],
          },
        ],
      },
      {
        id: "trigger-settings",
        title: "Discord Trigger settings",
        blocks: [
          {
            type: "table",
            columns: ["Setting", "Current behavior"],
            rows: [
              [
                "Variable Name",
                "Names the normalized interaction; default `discord`.",
              ],
              ["Discord Credential", "Required owned Discord App credential."],
              [
                "Slash Command",
                "Lowercase command name, default `/ask`, maximum 32 characters.",
              ],
              [
                "Private reply",
                "The checkbox value is saved, but the current acknowledgement and reply code does not apply an ephemeral flag.",
              ],
            ],
          },
          {
            type: "warning",
            title: "Self-service endpoint setup is incomplete",
            text: "Saving a configured Discord Trigger creates an enabled endpoint record, but the current settings panel neither displays the endpoint URL nor offers connect/status controls. It explicitly says endpoint connection is a later phase. A normal user cannot discover `<webhookId>` from the current UI, so do not invent or guess it.",
          },
        ],
      },
      {
        id: "discord-portal",
        title: "Discord Developer Portal setup",
        blocks: [
          {
            type: "paragraph",
            text: "The implemented endpoint format is shown below. In production, `your-domain.com` is the deployed NexFlow domain. Discord verifies this URL with a signed PING before accepting it.",
          },
          {
            type: "code",
            language: "text",
            code: "https://your-domain.com/api/webhooks/discord/<webhookId>",
          },
          {
            type: "list",
            ordered: true,
            items: [
              "In Discord Developer Portal, create a chat-input slash command whose name exactly matches the NexFlow trigger (for example `ask`).",
              "Add a required string option named `message`; the current normalizer requires it.",
              "Set the application's Interactions Endpoint URL to the NexFlow endpoint when your deployment has a supported way to obtain its generated webhook ID.",
              'Test `/ask message:"Hello"` and inspect NexFlow Executions if the final reply fails.',
            ],
          },
        ],
      },
      {
        id: "discord-variables",
        title: "Discord variables",
        blocks: [
          {
            type: "code",
            language: "text",
            code: "{{discord.interactionId}}\n{{discord.applicationId}}\n{{discord.command.name}}\n{{discord.command.options.message}}\n{{discord.context.guildId}}\n{{discord.context.channelId}}\n{{discord.user.id}}\n{{discord.user.username}}\n{{discord.user.globalName}}",
          },
        ],
      },
      {
        id: "reply-node",
        title: "Send Discord Reply",
        blocks: [
          {
            type: "paragraph",
            text: "Send Discord Reply can only be saved in a workflow with Discord Trigger. Set a unique Variable Name (default `discordReply`) and the Reply text, commonly `{{aiText.text}}`. Replies are limited to 2,000 Unicode characters. Allowed mentions are disabled to avoid unintended mentions.",
          },
          {
            type: "paragraph",
            text: "The result contains `status: responded`, the Discord message ID when returned, the sent text, and an ISO response timestamp.",
          },
        ],
      },
      {
        id: "discord-troubleshooting",
        title: "Discord troubleshooting",
        blocks: [
          {
            type: "table",
            columns: ["Problem", "Possible cause and fix"],
            rows: [
              [
                "The application did not respond",
                "The endpoint may not be reachable, endpoint setup may be incomplete, the command may not match, or queuing may have failed. Verify the deployed HTTPS route and inspect server/execution status.",
              ],
              [
                "Endpoint verification failed",
                "Confirm the Public Key, Application ID, HTTPS endpoint, and generated webhook ID. Discord requests must reach NexFlow unchanged for signature verification.",
              ],
              [
                "Unknown Webhook",
                "The interaction token may have expired or the original interaction is unavailable. Run a new slash command; replies must complete within the token lifetime.",
              ],
              [
                "Credential unavailable",
                "Select an owned Discord App credential whose Application ID and Public Key match the Discord application, then save.",
              ],
              [
                "Slash command unsupported",
                "Match the command name exactly and include a string option named `message`.",
              ],
              [
                "Stale local tunnel URL",
                "Update Discord's endpoint to the current public HTTPS URL. The current NexFlow panel does not automate this step.",
              ],
              [
                "Reply too long",
                "Keep the final response at or below 2,000 characters.",
              ],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "google-forms",
    title: "Google Forms Integration",
    description:
      "Start workflows from form submissions using NexFlow's generated Apps Script.",
    group: "Integrations",
    keywords: [
      "Apps Script",
      "form submit",
      "webhook secret",
      "answers",
      "form id",
    ],
    sections: [
      {
        id: "how-it-works",
        title: "How Google Forms works",
        blocks: [
          {
            type: "flow",
            steps: [
              "Google Form submission",
              "Installed Apps Script",
              "NexFlow webhook",
              "Google Forms Trigger",
              "Connected actions",
            ],
          },
          {
            type: "paragraph",
            text: "NexFlow does not connect to Google Forms through OAuth. The trigger generates a webhook URL, a one-time visible secret, and a ready-to-copy Apps Script. An installable form-submit trigger runs that script whenever a response is submitted.",
          },
        ],
      },
      {
        id: "node-settings",
        title: "Node settings",
        blocks: [
          {
            type: "table",
            columns: ["Setting", "Purpose"],
            rows: [
              ["Variable Name", "Names the result; default `googleForm`."],
              ["Form Name", "Optional label stored with the node for clarity."],
              [
                "Expected Form ID",
                "Optional form ID recorded in node settings. The current trigger executor validates webhook payload shape but does not enforce this field against submissions.",
              ],
            ],
          },
        ],
      },
      {
        id: "connect-form",
        title: "Connect a form",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Add Google Form, configure its fields, save the node, and save the workflow.",
              "Reopen settings and select `Generate Webhook`. Copy the secret immediately; it is shown only once.",
              "Copy the generated Apps Script.",
              "Open the Google Form, use the three-dot menu to open Apps Script, replace the default script, and save the project.",
              "In Apps Script Triggers, add a trigger for function `onFormSubmit`, event source `From form`, event type `On form submit`, then authorize it.",
              "Submit a test response through the form and inspect NexFlow Executions.",
            ],
          },
          {
            type: "warning",
            text: "Do not press Run directly for `onFormSubmit`. A manual Apps Script run has no form-submit event object and intentionally fails.",
          } as DocBlock,
        ],
      },
      {
        id: "webhook-controls",
        title: "Webhook controls and local URLs",
        blocks: [
          {
            type: "list",
            items: [
              "`Copy URL` copies the current public webhook route.",
              "`Copy Secret` is available only when a new or regenerated secret is shown.",
              "`Regenerate webhook secret` immediately invalidates the old script secret and requires replacing the installed script.",
              "`Copy Script` copies the generated code and remembers which URL that browser last copied so it can warn when the public URL changes.",
            ],
          },
          {
            type: "warning",
            title: "Localhost cannot receive Google submissions",
            text: "The trigger panel detects localhost and temporary Cloudflare Quick Tunnel URLs. If a tunnel hostname changes, update only `WEBHOOK_URL` in Apps Script. Do not regenerate the secret merely because the public URL changed.",
          },
        ],
      },
      {
        id: "form-output",
        title: "Form output and variables",
        blocks: [
          {
            type: "code",
            language: "json",
            code: '{\n  "data": {\n    "eventId": "response-id",\n    "submittedAt": "2026-08-10T10:00:00.000Z",\n    "form": { "id": "form-id", "title": "Feedback" },\n    "response": {\n      "id": "response-id",\n      "answers": { "Email": "person@example.com" },\n      "answerList": [{ "question": "Email", "value": "person@example.com" }]\n    }\n  }\n}',
          },
          {
            type: "paragraph",
            text: "Use `{{googleForm.data.response.answers.Email}}` when a question title is a valid path segment. `answerList` is useful when titles contain spaces or when another action consumes the complete JSON array.",
          },
        ],
      },
    ],
  },
  {
    slug: "http-request",
    title: "HTTP Request",
    description: "Call a public REST API and pass its response to later nodes.",
    group: "Nodes",
    keywords: ["REST", "GET", "POST", "headers", "JSON body", "response"],
    sections: [
      {
        id: "settings",
        title: "Supported settings",
        blocks: [
          {
            type: "table",
            columns: ["Field", "Current UI behavior"],
            rows: [
              [
                "Variable Name",
                "Required output name, for example `myApiCall`.",
              ],
              ["HTTP Method", "GET, POST, PUT, PATCH, or DELETE."],
              [
                "Endpoint URL",
                "Required public HTTP/HTTPS URL. Put query parameters directly in the URL. Templates are supported.",
              ],
              [
                "Headers",
                "Repeatable key/value rows. Use them for content negotiation or authorization when appropriate.",
              ],
              [
                "Body",
                "Shown for every method except GET. Must be valid JSON and may contain templates.",
              ],
            ],
          },
          {
            type: "note",
            text: "Although older/internal data shapes recognize fields such as query parameters, timeout, or retry, the current settings panel does not expose controls for them. This guide documents only the current UI.",
          } as DocBlock,
        ],
      },
      {
        id: "rest-example",
        title: "REST API example",
        blocks: [
          {
            type: "code",
            language: "text",
            code: "Variable Name: customerLookup\nMethod: POST\nEndpoint URL: https://api.example.com/customers\nHeader: Content-Type = application/json",
          },
          {
            type: "code",
            language: "json",
            code: '{\n  "email": "{{googleForm.data.response.answers.Email}}"\n}',
          },
          {
            type: "paragraph",
            text: "A later node can read JSON with `{{customerLookup.data.id}}`, response status with `{{customerLookup.statusCode}}`, or plain text with `{{customerLookup.body}}`.",
          },
        ],
      },
      {
        id: "response",
        title: "Response output",
        blocks: [
          {
            type: "code",
            language: "json",
            code: '{\n  "status": 200,\n  "statusCode": 200,\n  "statusText": "OK",\n  "headers": { "content-type": "application/json" },\n  "contentType": "application/json",\n  "body": null,\n  "data": { "id": 42 }\n}',
          },
          {
            type: "paragraph",
            text: "Valid JSON is returned in `data` and sets `body` to null. A non-JSON response is returned as plain-text `body` with `data` null. A response claiming JSON but containing malformed JSON fails the node.",
          },
        ],
      },
      {
        id: "http-security",
        title: "Safety and limitations",
        blocks: [
          {
            type: "list",
            items: [
              "URLs must use HTTP or HTTPS and cannot contain embedded usernames or passwords.",
              "Localhost, loopback, link-local, private-network, multicast, and other unsafe resolved addresses are blocked.",
              "NexFlow adds an idempotency key for durable workflow executions.",
              "Non-success HTTP responses fail the node. Execution errors omit response bodies from user-visible history and redact common token/secret patterns.",
              "GET has no body. Non-GET bodies are sent as JSON.",
            ],
          },
        ],
      },
      {
        id: "http-errors",
        title: "Common errors",
        blocks: [
          {
            type: "table",
            columns: ["Problem", "Fix"],
            rows: [
              [
                "Needs a URL / invalid URL",
                "Enter a complete public HTTP or HTTPS URL.",
              ],
              [
                "Hostname could not be resolved",
                "Check the domain name and public DNS.",
              ],
              [
                "Cannot target private network",
                "Use a publicly reachable endpoint; internal services are intentionally blocked.",
              ],
              [
                "Malformed JSON",
                "Correct the request Body or the upstream API's JSON response.",
              ],
              [
                "Failed with status 4xx/5xx",
                "Check the API contract, authentication header, URL, and request body.",
              ],
              [
                "Timed out",
                "The current UI has no timeout control; improve the target endpoint or retry with a new execution.",
              ],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "executions",
    title: "Executions",
    description:
      "Inspect every durable workflow run and debug node-level failures.",
    group: "Using NexFlow",
    keywords: ["pending", "running", "success", "failed", "history", "debug"],
    sections: [
      {
        id: "what-is-execution",
        title: "What is an execution?",
        blocks: [
          {
            type: "paragraph",
            text: "An execution is one run of one workflow. Manual runs and accepted webhook events create durable records. The run is queued and processed asynchronously; the editor listens for real-time status updates and also checks persisted state as a fallback.",
          },
          {
            type: "table",
            columns: ["Status", "Meaning"],
            rows: [
              [
                "PENDING",
                "The run or node has been created and is waiting to start.",
              ],
              ["RUNNING", "Processing has started."],
              [
                "SUCCESS",
                "The reachable workflow path completed successfully.",
              ],
              [
                "FAILED",
                "A validation, provider, template, network, or node error stopped the run.",
              ],
            ],
          },
        ],
      },
      {
        id: "execution-list",
        title: "Execution list controls",
        blocks: [
          {
            type: "list",
            items: [
              "Search by workflow name.",
              "Filter by All statuses, Pending, Running, Success, or Failed.",
              "Filter by one of your workflows.",
              "Select Refresh to reload the list and workflow options.",
              "Use Previous and Next to page through results.",
              "Select an execution card to open its detail page.",
            ],
          },
          {
            type: "paragraph",
            text: "Each card shows workflow name, shortened execution ID, status, trigger, created/start/completion times in UTC, duration, and a safe error when present.",
          },
        ],
      },
      {
        id: "execution-detail",
        title: "Execution details",
        blocks: [
          {
            type: "paragraph",
            text: "The summary contains trigger, timestamps, duration, workflow name, full execution ID, and workflow-level error. Node execution history is shown in execution order with each node's type, ID, status, timestamps, duration, error, and—when permitted—a safe result summary.",
          },
          {
            type: "note",
            title: "Safe summaries",
            text: "History does not return full webhook payloads, AI text, HTTP bodies, or provider secrets. It may show safe metadata such as HTTP status/content type, Gemini provider/model/token usage, Manual Trigger status, or Telegram send identifiers.",
          },
        ],
      },
      {
        id: "debug-failure",
        title: "Debug a failed workflow",
        blocks: [
          {
            type: "list",
            ordered: true,
            items: [
              "Open the failed execution and find the first failed node in Node execution history.",
              "Read its bounded error message and identify whether it concerns settings, credentials, a template, an external provider, or a network response.",
              "Return to the workflow, open that node's settings, and correct the value. Verify the node is connected to every variable source it references.",
              "Save the workflow. For Manual Trigger, run it again. For webhooks, send a new external event.",
              "Open the new execution; previous execution history remains unchanged.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "settings",
    title: "Settings",
    description:
      "Manage the profile, password, sessions, and account information actually available today.",
    group: "Account",
    keywords: ["profile", "password", "sessions", "account", "user id"],
    sections: [
      {
        id: "profile",
        title: "Profile",
        blocks: [
          {
            type: "list",
            items: [
              "Review your avatar or initials, display name, and sign-in email.",
              "Edit Display name, then Save changes; Reset restores the loaded name.",
              "Email is read-only because a verified change-email delivery flow is not configured.",
              "Avatar upload is unavailable because no upload provider is configured.",
              "Account created shows the creation timestamp in UTC.",
            ],
          },
        ],
      },
      {
        id: "security",
        title: "Security",
        blocks: [
          {
            type: "paragraph",
            text: "Accounts with an email/password login can change their password by entering the current password, a new password, and confirmation. The new password must be 8–128 characters. The current session remains active.",
          },
          {
            type: "paragraph",
            text: "For social-only accounts, password management is unavailable and the connected provider manages authentication. Password-reset email recovery is not configured in the current product.",
          },
        ],
      },
      {
        id: "sessions",
        title: "Sessions",
        blocks: [
          {
            type: "paragraph",
            text: "Active Sessions lists devices, marks the current session, and shows created, last-active, and expiry times. You may revoke an individual non-current session or use Sign out all other sessions. Both actions ask for confirmation; the current device remains signed in.",
          },
          {
            type: "note",
            text: "If Better Auth cannot safely list sessions for the current login, Settings asks you to sign out and sign in again before reviewing or revoking devices.",
          } as DocBlock,
        ],
      },
      {
        id: "account",
        title: "Account",
        blocks: [
          {
            type: "list",
            items: [
              "View and copy your User ID and review account creation time.",
              "See whether email/password is connected.",
              "Review connected login methods and when each was connected. Provider secrets are never displayed.",
              "Account linking/unlinking is read-only in the current Settings UI.",
              "Account deletion is unavailable; the Danger Zone explains that a verified deletion flow has not been enabled.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "authentication",
    title: "Authentication",
    description:
      "Sign up, sign in, use configured social providers, and sign out.",
    group: "Account",
    keywords: [
      "login",
      "signup",
      "Google sign in",
      "GitHub sign in",
      "sign out",
    ],
    sections: [
      {
        id: "sign-up",
        title: "Sign Up",
        blocks: [
          {
            type: "paragraph",
            text: "The Sign Up form asks for Name, Email, Password, and Confirm Password. Passwords must be 8–128 characters and both entries must match. Successful registration automatically signs you in and opens `/dashboard`.",
          },
        ],
      },
      {
        id: "sign-in",
        title: "Sign In",
        blocks: [
          {
            type: "paragraph",
            text: "Enter your email and password. Successful sign-in opens the Dashboard. Generic user-facing errors avoid revealing account details. There is no password-recovery link because password-reset email delivery is not configured.",
          },
        ],
      },
      {
        id: "social-login",
        title: "Google and GitHub",
        blocks: [
          {
            type: "paragraph",
            text: "Google and GitHub buttons appear on both forms. Each provider is usable only when the deployment has both required OAuth configuration values. Otherwise its button is disabled and labeled `Not configured`. OAuth returns to the Dashboard on success and shows a bounded error on failure.",
          },
          {
            type: "tip",
            text: "If a social button is unavailable, use email/password or contact the NexFlow deployment administrator. Normal users do not need to configure OAuth client secrets.",
          } as DocBlock,
        ],
      },
      {
        id: "sign-out",
        title: "Sign Out",
        blocks: [
          {
            type: "paragraph",
            text: "Select `Sign out` at the bottom of the authenticated sidebar. NexFlow ends the current session and navigates to Sign In. To end other sessions without leaving the current device, use Settings → Sessions.",
          },
        ],
      },
    ],
  },
  {
    slug: "billing",
    title: "Billing and Subscription",
    description: "Understand the current upgrade and billing portal controls.",
    group: "Account",
    keywords: ["Polar", "upgrade", "subscription", "portal", "Pro"],
    sections: [
      {
        id: "current-controls",
        title: "Current billing controls",
        blocks: [
          {
            type: "paragraph",
            text: "NexFlow integrates its authenticated billing controls with Polar. When the account has no active subscription, the sidebar shows `Upgrade to Pro`, which starts checkout for the configured NexFlow product. `Billing Portal` is always present and asks the billing integration to open the customer's portal.",
          },
          {
            type: "paragraph",
            text: "Workflow creation uses the application's premium procedure. If the server reports a plan limit, the workflow list opens the upgrade modal instead of creating the workflow.",
          },
        ],
      },
      {
        id: "billing-limitations",
        title: "What is not shown in NexFlow",
        blocks: [
          {
            type: "callout",
            tone: "note",
            text: "There is no native NexFlow billing page with invoices, prices, plan comparison, cancellation, payment methods, or renewal dates. Those details depend on the external checkout/customer portal and its deployment configuration. This documentation does not claim a particular price or entitlement set.",
          },
        ],
      },
    ],
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting Center",
    description:
      "Find the likely cause of common workflow, integration, credential, and execution problems.",
    group: "Help",
    keywords: ["errors", "fix", "failed", "webhook", "credential", "debug"],
    sections: [
      {
        id: "workflow-issues",
        title: "Workflow issues",
        blocks: [
          {
            type: "table",
            columns: ["Problem", "Possible cause", "How to fix it"],
            rows: [
              [
                "Only one trigger is allowed",
                "A trigger already exists.",
                "Keep one trigger and delete the other.",
              ],
              [
                "Add exactly one manual trigger before executing",
                "The editor button is being used with no Manual Trigger or a webhook trigger.",
                "Add Manual Trigger for button-run testing, or start webhook workflows from their external service.",
              ],
              [
                "Trigger must be first",
                "A connection points into the trigger.",
                "Remove the incoming connection and connect outward from the trigger.",
              ],
              [
                "Variable name must be unique",
                "Two nodes use the same Variable Name.",
                "Rename one node and update downstream templates.",
              ],
              [
                "Cycle cannot be executed",
                "Connections form a loop.",
                "Remove the loop so dependencies flow forward.",
              ],
              [
                "Disconnected node never runs",
                "Only nodes reachable from the trigger execute.",
                "Connect the node to the intended path and save.",
              ],
            ],
          },
        ],
      },
      {
        id: "credential-issues",
        title: "Credential issues",
        blocks: [
          {
            type: "table",
            columns: ["Problem", "Possible cause", "How to fix it"],
            rows: [
              [
                "Selected credential unavailable",
                "It was deleted, belongs to another user, has the wrong provider, or cannot be decrypted.",
                "Select or create an owned credential of the required provider and save.",
              ],
              [
                "Encryption not configured",
                "The deployment lacks a valid credential-encryption key.",
                "Contact the deployment administrator; do not paste the secret elsewhere as a workaround.",
              ],
              [
                "Secret rejected by provider",
                "The key/token is invalid, expired, revoked, or for another application.",
                "Replace the credential from its detail page and retry.",
              ],
            ],
          },
        ],
      },
      {
        id: "integration-issues",
        title: "Telegram, Discord, and Google Forms",
        blocks: [
          {
            type: "list",
            items: [
              "Telegram: Refresh Status, read the last Telegram error, and Update Webhook after any public URL change.",
              "Discord: confirm Application ID/Public Key, exact command name, required `message` option, HTTPS reachability, and the current endpoint-discovery limitation.",
              "Google Forms: submit through the form—not Apps Script's Run button—check the installed trigger, current `WEBHOOK_URL`, and one-time secret.",
              "For every webhook integration, a stale local tunnel URL prevents the external service from reaching NexFlow.",
            ],
          },
        ],
      },
      {
        id: "ai-http-issues",
        title: "AI and HTTP issues",
        blocks: [
          {
            type: "list",
            items: [
              "Gemini quota, invalid key, or unavailable model messages are safe provider summaries. Correct the credential/model or retry later.",
              "A template error usually means the variable is misspelled, not upstream, or the property path is wrong.",
              "HTTP failures include status and bounded context, while response bodies and common secret patterns are removed from execution history.",
              "HTTP Request intentionally blocks private/internal addresses; expose a suitable public endpoint instead of trying to bypass the restriction.",
            ],
          },
        ],
      },
      {
        id: "execution-issues",
        title: "Execution issues",
        blocks: [
          {
            type: "list",
            items: [
              "Pending means queued but not started. Refresh Executions and allow the asynchronous worker time to claim it.",
              "If queuing fails, NexFlow marks the execution Failed with `Workflow execution could not be queued`.",
              "A running editor execution disables Save and Execute to avoid overlapping changes.",
              "Use the execution detail's first failed node, not only the final workflow status, to locate the cause.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "security",
    title: "Security and Privacy",
    description:
      "A factual overview of the safeguards implemented in the current NexFlow repository.",
    group: "Account",
    keywords: ["encryption", "ownership", "signature", "redaction", "privacy"],
    sections: [
      {
        id: "credential-protection",
        title: "Credential protection",
        blocks: [
          {
            type: "paragraph",
            text: "Credential plaintext is encrypted before database storage with AES-256-GCM using a random 12-byte nonce and authenticated encryption tag. Stored records include a versioned encryption envelope. The UI receives safe metadata and `hasSecret`, never the encrypted or plaintext secret.",
          },
          {
            type: "paragraph",
            text: "Nodes store credential IDs. At execution time, provider-specific resolvers require the credential ID, current user ID, and expected provider before decrypting the secret. Replacement values are cleared from client state after successful updates.",
          },
        ],
      },
      {
        id: "ownership-isolation",
        title: "Ownership and data isolation",
        blocks: [
          {
            type: "paragraph",
            text: "Authenticated workflow, credential, execution, settings, realtime, and webhook-management queries scope records to the signed-in user. Workflow saves reject node/connection IDs from another workflow and reject unavailable Telegram or Discord credentials.",
          },
          {
            type: "paragraph",
            text: "Execution history returns user-owned runs and safe result summaries. Full trigger payloads and sensitive node outputs are intentionally excluded from the history response.",
          },
        ],
      },
      {
        id: "webhook-security",
        title: "Webhook verification",
        blocks: [
          {
            type: "list",
            items: [
              "Telegram registers a generated secret token with Telegram and validates incoming webhook credentials/configuration before queuing.",
              "Google Forms uses a one-time visible generated secret; only its hash is stored, and the secret must accompany Apps Script requests.",
              "Discord verifies the Ed25519 signature over Discord's timestamp and raw request body using the credential's Public Key.",
              "Discord interaction tokens are encrypted at rest and bounded by their interaction-derived expiry time.",
              "Webhook payload sizes are capped and duplicate event IDs are handled idempotently.",
            ],
          },
        ],
      },
      {
        id: "safe-errors",
        title: "Safe user-visible errors",
        blocks: [
          {
            type: "paragraph",
            text: "Execution errors are trimmed, limited in length, and redact common authorization, API-key, token, password, and secret patterns. HTTP response bodies are omitted from execution history. Provider-specific executors convert unknown failures into bounded user-facing messages.",
          },
        ],
      },
      {
        id: "no-compliance-claims",
        title: "Scope of these guarantees",
        blocks: [
          {
            type: "warning",
            text: "The repository does not establish certifications or compliance claims such as SOC 2, ISO 27001, HIPAA, or GDPR certification. Encryption also depends on correct deployment configuration and operational key management. Evaluate the deployment and your own requirements before using sensitive data.",
          } as DocBlock,
        ],
      },
    ],
  },
  {
    slug: "faq",
    title: "Frequently Asked Questions",
    description: "Direct answers to common NexFlow questions.",
    group: "Help",
    keywords: [
      "FAQ",
      "supported integrations",
      "keys",
      "automatic",
      "AI output",
    ],
    sections: [
      {
        id: "what-is-it",
        title: "What is NexFlow?",
        blocks: [
          {
            type: "paragraph",
            text: "NexFlow is a visual workflow automation platform. Connect one trigger to action nodes to process events, call services, generate AI text, and send results.",
          },
        ],
      },
      {
        id: "automatic-runs",
        title: "Do workflows run automatically?",
        blocks: [
          {
            type: "paragraph",
            text: "Webhook-triggered workflows run when their configured external service sends an accepted event. Manual Trigger workflows run only when you select Execute workflow. Workflows are created active, but the current UI has no activation toggle.",
          },
        ],
      },
      {
        id: "trigger-action",
        title: "What are Triggers and Actions?",
        blocks: [
          {
            type: "paragraph",
            text: "A Trigger is the one starting event. An Action is a later connected step that performs work. One workflow can contain only one trigger.",
          },
        ],
      },
      {
        id: "why-credentials",
        title: "Why do I need Credentials?",
        blocks: [
          {
            type: "paragraph",
            text: "External providers must authenticate requests. Credentials let NexFlow store an encrypted provider secret once while workflow nodes keep only its ID.",
          },
        ],
      },
      {
        id: "workflow-failed",
        title: "Why did my workflow fail?",
        blocks: [
          {
            type: "paragraph",
            text: "Open Executions, select the failed run, and find the first failed node. Its safe error usually identifies invalid settings, a missing credential, template path, provider response, or network problem.",
          },
        ],
      },
      {
        id: "use-ai-output",
        title: "How do I use AI output in another node?",
        blocks: [
          {
            type: "paragraph",
            text: "Connect AI Text Generation upstream of the next node, keep its default Variable Name `aiText` or choose a unique name, and use `{{aiText.text}}`.",
          },
        ],
      },
      {
        id: "secret-exposure",
        title: "Does NexFlow expose my API keys?",
        blocks: [
          {
            type: "paragraph",
            text: "Credential secrets are encrypted before storage, not returned by credential APIs, and not embedded in workflow node data. You still must protect your account and the deployment's encryption configuration.",
          },
        ],
      },
      {
        id: "webhook-stopped",
        title: "Why did my Telegram or Discord webhook stop working?",
        blocks: [
          {
            type: "paragraph",
            text: "A changed local tunnel URL is a common cause. Telegram offers Update Webhook in its settings. Discord's current settings do not expose endpoint management, so update the Discord Developer Portal endpoint through the deployment's supported operational process.",
          },
        ],
      },
      {
        id: "supported",
        title: "Which integrations are supported?",
        blocks: [
          {
            type: "paragraph",
            text: "Current executable nodes cover Manual Trigger, Telegram, Discord HTTP Interactions, Google Forms through Apps Script, Google Gemini AI Text Generation, and public HTTP Requests. Discord's user-facing endpoint setup remains incomplete.",
          },
        ],
      },
      {
        id: "openai-claude",
        title: "Are OpenAI and Claude supported?",
        blocks: [
          {
            type: "callout",
            tone: "coming-soon",
            text: "No. Both are UI-only disabled placeholders marked Coming Soon. They cannot be added to a canvas or executed, and there are no OpenAI/Anthropic credentials or API calls.",
          },
        ],
      },
    ],
  },
  {
    slug: "future-work",
    title: "Future Work",
    description:
      "Features visible in NexFlow that are not currently executable.",
    group: "Help",
    keywords: ["coming soon", "OpenAI", "Claude", "Anthropic", "roadmap"],
    sections: [
      {
        id: "openai",
        title: "OpenAI Text Generation",
        blocks: [
          {
            type: "callout",
            tone: "coming-soon",
            title: "Coming Soon",
            text: "The selector describes this placeholder as: Generate text using OpenAI models — planned integration.",
          },
          {
            type: "paragraph",
            text: "It is a disabled selector item with no executable node type, settings, credentials, executor, environment configuration, or OpenAI API integration in the current product.",
          },
        ],
      },
      {
        id: "claude",
        title: "Claude Text Generation",
        blocks: [
          {
            type: "callout",
            tone: "coming-soon",
            title: "Coming Soon",
            text: "The selector describes this placeholder as: Generate text using Anthropic Claude — planned integration.",
          },
          {
            type: "paragraph",
            text: "It is a disabled selector item with no executable node type, settings, credentials, executor, environment configuration, or Anthropic API integration in the current product.",
          },
        ],
      },
      {
        id: "roadmap-boundary",
        title: "No roadmap date",
        blocks: [
          {
            type: "note",
            text: "The repository does not provide release dates or a broader public roadmap. Coming Soon indicates future intent only and is not a promise of timing or final behavior.",
          } as DocBlock,
        ],
      },
    ],
  },
];

export const docsGroups = [
  ...new Set(docsArticles.map((article) => article.group)),
];

export const getDocArticle = (slug: string) =>
  docsArticles.find((article) => article.slug === slug);

const blockText = (block: DocBlock) => {
  switch (block.type) {
    case "paragraph":
      return block.text;
    case "list":
      return block.items.join(" ");
    case "code":
      return block.code;
    case "callout":
      return `${block.title ?? ""} ${block.text}`;
    case "note":
    case "tip":
    case "warning":
    case "coming-soon":
      return `${block.title ?? ""} ${block.text}`;
    case "flow":
      return block.steps.join(" ");
    case "table":
      return [...block.columns, ...block.rows.flat()].join(" ");
    case "cards":
      return block.items.map((item) => `${item.title} ${item.text}`).join(" ");
  }
};

export const docsSearchEntries = docsArticles.flatMap((article) => [
  {
    articleSlug: article.slug,
    articleTitle: article.title,
    sectionId: undefined,
    sectionTitle: article.title,
    text: [article.title, article.description, ...article.keywords].join(" "),
  },
  ...article.sections.map((section) => ({
    articleSlug: article.slug,
    articleTitle: article.title,
    sectionId: section.id,
    sectionTitle: section.title,
    text: [
      article.title,
      article.description,
      ...article.keywords,
      section.title,
      ...section.blocks.map(blockText),
    ].join(" "),
  })),
]);
