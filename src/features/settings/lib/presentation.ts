const settingsDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const formatSettingsDate = (value: Date | string) =>
  `${settingsDateFormatter.format(new Date(value))} UTC`;

export const getUserInitials = (name: string, email: string) => {
  const source = name.trim() || email.split("@")[0] || "N";
  const words = source.split(/\s+/u).filter(Boolean);
  const initials =
    words.length > 1
      ? `${words[0]?.charAt(0) ?? ""}${words.at(-1)?.charAt(0) ?? ""}`
      : source.slice(0, 2);
  return initials.toUpperCase();
};

export const shortenUserId = (id: string) =>
  id.length <= 18 ? id : `${id.slice(0, 10)}…${id.slice(-6)}`;
