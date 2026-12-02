import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { type PrismaClient } from "../generated/client.js";
import { optionsRoutes } from "./options.js";
import { characterRoutes } from "./characters.js";
import { accountAuth } from "./auth.js";

export function createApp(
  db: PrismaClient,
  options: {
    secret: Parameters<typeof accountAuth>[1];
    mail: Parameters<typeof accountAuth>[2];
    origin: string;
    moderators?: ReadonlySet<string>;
    authRateLimit?: number;
    characterOnline?: (id: string) => boolean;
  },
) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    const origin = req.get("Origin");
    if (origin === options.origin) {
      res.vary("Origin");
      res.set("Access-Control-Allow-Origin", origin);
      res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });
  app.use(express.json({ limit: "8kb" }));
  const auth = accountAuth(
    db,
    options.secret,
    options.mail,
    options.authRateLimit,
  );
  app.use("/api/auth", auth.router);
  app.use(
    "/api/characters",
    characterRoutes(db, auth.authenticate, options.characterOnline),
  );
  app.use(
    "/api",
    optionsRoutes(db, auth.authenticate, options.moderators ?? new Set()),
  );
  app.get("/health", async (_req, res) => {
    try {
      await db.$queryRaw`SELECT 1`;
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });
  app.use(
    (error: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (res.headersSent) {
        next(error);
        return;
      }
      if (error instanceof SyntaxError) {
        res.status(400).json({ error: "invalid_json" });
        return;
      }
      if (
        typeof error === "object" &&
        error &&
        "status" in error &&
        error.status === 413
      ) {
        res.status(413).json({ error: "payload_too_large" });
        return;
      }
      res.status(500).json({ error: "internal_error" });
    },
  );
  return { app, auth };
}
