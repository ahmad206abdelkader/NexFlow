export type DiscordInitialResponseType = 1 | 5;

export const createDiscordInitialResponse = (
  type: DiscordInitialResponseType,
) =>
  new Response(JSON.stringify({ type }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
