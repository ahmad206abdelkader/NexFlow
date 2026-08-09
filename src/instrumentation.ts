import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("../sentry.server.config");
    const { preloadDiscordVerificationEndpoints } = await import(
      "@/features/discord/server/verification-cache"
    );
    try {
      await preloadDiscordVerificationEndpoints();
    } catch {
      console.error("Discord verification cache preload failed.");
    }
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("../sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
