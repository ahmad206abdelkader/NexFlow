import { NextResponse } from "next/server";
import {
  processTelegramWebhook,
  readLimitedTelegramBody,
  TelegramWebhookError,
} from "@/features/telegram/server/webhook-service";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ webhookId: string }> },
) {
  try {
    const { webhookId } = await params;
    const rawBody = await readLimitedTelegramBody(request);
    const result = await processTelegramWebhook({
      webhookId,
      secret: request.headers.get("x-telegram-bot-api-secret-token"),
      rawBody,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof TelegramWebhookError) {
      return NextResponse.json(
        {
          ok: false,
          error: { code: error.code, message: error.message },
        },
        { status: error.status },
      );
    }

    console.error("Telegram webhook processing failed.");
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "TELEGRAM_EVENT_SEND_FAILED",
          message: "The webhook could not be processed.",
        },
      },
      { status: 500 },
    );
  }
}
