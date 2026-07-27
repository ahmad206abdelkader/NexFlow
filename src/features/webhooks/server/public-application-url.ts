import { TRPCError } from "@trpc/server";

export const getPublicApplicationUrl = () => {
  const configuredUrl =
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined) ??
    (process.env.NODE_ENV === "development"
      ? "http://localhost:3000"
      : undefined);

  if (!configuredUrl) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "The application URL is not configured.",
    });
  }

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "The application URL is invalid.",
    });
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "The application URL is invalid.",
    });
  }

  return url.origin;
};
