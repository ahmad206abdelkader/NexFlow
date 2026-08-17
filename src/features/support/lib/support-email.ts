import type { SupportMessageValues } from "../schema";

export const SUPPORT_EMAIL = "ahmadabdelqaderzdev@gmail.com";

type SupportEmailInput = SupportMessageValues & {
  user: {
    name: string;
    email: string;
  };
};

export const buildSupportEmailUrl = ({
  user,
  subject,
  message,
}: SupportEmailInput) => {
  const emailSubject = `[NexFlow Support] ${subject.trim()}`;
  const emailBody = [
    `Name: ${user.name}`,
    `Account email: ${user.email}`,
    "",
    message.trim(),
  ].join("\r\n");

  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
};
