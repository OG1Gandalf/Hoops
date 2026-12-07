import "server-only";

import { getEmailConfig } from "./config";

export type EmailConnectionStatus = "not_connected" | "test_mode" | "connected";

export function getEmailConnectionStatus(): {
  status: EmailConnectionStatus;
  label: string;
  from: string;
} {
  const config = getEmailConfig();
  if (!config.configured) {
    return {
      status: "not_connected",
      label: "Not connected",
      from: config.from,
    };
  }
  if (config.usingSharedSender) {
    return {
      status: "test_mode",
      label: "Test mode (only delivers to the account owner)",
      from: config.from,
    };
  }
  return {
    status: "connected",
    label: "Connected",
    from: config.from,
  };
}
