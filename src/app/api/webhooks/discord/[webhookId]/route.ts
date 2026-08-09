import { after, NextResponse } from "next/server";
import { createDiscordInitialResponse } from "@/features/discord/server/http-response";
import {
  DISCORD_INTERACTION_ERROR_CODES,
  DiscordInteractionError,
  processDiscordInteraction,
  readDiscordInteractionBody,
  runDiscordInteractionAfterResponse,
} from "@/features/discord/server/interaction-service";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ webhookId: string }> },
) {
  const receivedAt = performance.now();

  try {
    const { webhookId } = await params;
    const rawBody = await readDiscordInteractionBody(request);
    const result = await processDiscordInteraction({
      webhookId,
      signature: request.headers.get("x-signature-ed25519"),
      timestamp: request.headers.get("x-signature-timestamp"),
      rawBody,
    });

    const response = createDiscordInitialResponse(result.type);
    if (result.type === 5) {
      const responsePreparationLatencyMs = Number(
        (performance.now() - receivedAt).toFixed(1),
      );
      response.headers.set(
        "server-timing",
        `discord-ack-prepared;dur=${responsePreparationLatencyMs}`,
      );
    }

    after(async () => {
      if (result.type === 5) {
        console.info("Discord acknowledgement returned.", {
          acknowledgementLatencyMs: Number(
            (performance.now() - receivedAt).toFixed(1),
          ),
          httpStatus: response.status,
          responseType: result.type,
        });
      }

      try {
        await runDiscordInteractionAfterResponse(result.afterResponse);
      } catch (error) {
        console.error("Discord interaction post-response work failed.", {
          interactionId: result.type === 5 ? result.interactionId : undefined,
          errorCode:
            error instanceof DiscordInteractionError
              ? error.code
              : DISCORD_INTERACTION_ERROR_CODES.eventSendFailed,
        });
      }
    });

    return response;
  } catch (error) {
    if (error instanceof DiscordInteractionError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status },
      );
    }

    console.error("Discord interaction processing failed.");
    return NextResponse.json(
      {
        error: {
          code: "DISCORD_EVENT_SEND_FAILED",
          message: "The Discord interaction could not be processed.",
        },
      },
      { status: 500 },
    );
  }
}
