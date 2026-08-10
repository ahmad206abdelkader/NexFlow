import { credentialsRouter } from "@/features/credentials/server/router";
import { dashboardRouter } from "@/features/dashboard/server/router";
import { executionsRouter } from "@/features/executions/history/server/router";
import { settingsRouter } from "@/features/settings/server/router";
import { telegramWebhooksRouter } from "@/features/telegram/server/router";
import { templatesRouter } from "@/features/templates/server/router";
import { googleFormsWebhooksRouter } from "@/features/triggers/google-forms/server/router";
import { workflowsRouter } from "@/features/workflow/server/routers";
import { createTRPCRouter } from "../init";

export const appRouter = createTRPCRouter({
  credentials: credentialsRouter,
  dashboard: dashboardRouter,
  executions: executionsRouter,
  settings: settingsRouter,
  templates: templatesRouter,
  workflows: workflowsRouter,
  googleFormsWebhooks: googleFormsWebhooksRouter,
  telegramWebhooks: telegramWebhooksRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
