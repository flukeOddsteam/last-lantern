import { createServer } from "node:http";
import { openDatabase } from "./db.js";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import nodemailer from "nodemailer";
import pino from "pino";
import { createApp } from "./app.js";
import { Hearthhold, characterOnline } from "./hearthhold.js";
import { readConfig } from "./config.js";

const config = readConfig();
const logger = pino();
const db = openDatabase();
const smtp = config.smtpUrl
  ? nodemailer.createTransport(config.smtpUrl)
  : undefined;
const { app, auth } = createApp(db, {
  characterOnline,
  secret: config.secret,
  origin: config.clientOrigin,
  moderators: config.moderators,
  authRateLimit: config.authRateLimit,
  async mail(email, kind, token) {
    const link = new URL(config.appUrl);
    link.hash = new URLSearchParams({ action: kind, token }).toString();
    if (!smtp) {
      logger.info({ email, kind, url: link.href }, "Development email");
      return;
    }
    await smtp.sendMail({
      from: config.smtpFrom,
      to: email,
      subject:
        kind === "verify"
          ? "Verify your Last Lantern account"
          : "Reset your Last Lantern password",
      text: link.href,
    });
  },
});
const server = new Server({
  transport: new WebSocketTransport({ server: createServer(app) }),
});
server.define("hearthhold", Hearthhold, {
  db,
  authenticate: auth.authenticate,
});
server.onShutdown(() => db.$disconnect());
await db.$connect();
await server.listen(config.port, "0.0.0.0");
logger.info({ port: config.port }, "Last Lantern server listening");
