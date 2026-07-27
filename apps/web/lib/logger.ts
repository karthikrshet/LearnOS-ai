import "server-only";

import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["req.headers.authorization", "req.headers.cookie", "password", "apiKey", "token"],
  transport: isProduction ? undefined : { target: "pino-pretty", options: { colorize: true } }
});
