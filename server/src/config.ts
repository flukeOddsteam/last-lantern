import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";

export function readConfig() {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const production = process.env.NODE_ENV === "production";
  const secret =
    process.env.ACCESS_TOKEN_SECRET ||
    (production ? "" : randomBytes(32).toString("hex"));
  if (Buffer.byteLength(secret) < 32)
    throw new Error("ACCESS_TOKEN_SECRET must be at least 32 bytes");
  const authRateLimit = Number(process.env.AUTH_RATE_LIMIT ?? 30);
  if (!Number.isSafeInteger(authRateLimit) || authRateLimit < 1)
    throw new Error("AUTH_RATE_LIMIT must be a positive integer");
  const smtpUrl = process.env.SMTP_URL;
  const smtpFrom = process.env.SMTP_FROM;
  if (production && (!smtpUrl || !smtpFrom))
    throw new Error("SMTP_URL and SMTP_FROM are required in production");
  return {
    port: Number(process.env.PORT || 2567),
    clientOrigin: new URL(process.env.CLIENT_ORIGIN || "http://localhost:5173")
      .origin,
    appUrl: new URL(
      process.env.PUBLIC_APP_URL || "http://localhost:5173/play.html",
    ),
    secret: new TextEncoder().encode(secret),
    authRateLimit,
    moderators: new Set(
      (process.env.MODERATOR_EMAILS ?? "")
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    ),
    smtpUrl,
    smtpFrom,
  };
}
