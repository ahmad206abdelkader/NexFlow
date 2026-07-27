export {
  generateWebhookSecret as generateGoogleFormsWebhookSecret,
  hashWebhookSecret as hashGoogleFormsWebhookSecret,
  hashWebhookValue as hashGoogleFormsWebhookValue,
  verifyWebhookSecret as verifyGoogleFormsWebhookSecret,
} from "@/features/webhooks/server/secret";

export const stableJsonStringify = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map(stableJsonStringify).join(",")}]`;
  }

  if (typeof value === "object" && value !== null) {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(
        ([key, entry]) =>
          `${JSON.stringify(key)}:${stableJsonStringify(entry)}`,
      )
      .join(",")}}`;
  }

  return JSON.stringify(value);
};
