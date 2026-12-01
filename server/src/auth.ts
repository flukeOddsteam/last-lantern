import { createHash, randomBytes } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { Prisma, type PrismaClient } from "../generated/client.js";
import { Router, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

type Grant = "verify" | "reset";
type Mail = (email: string, kind: Grant, token: string) => Promise<void>;
const WEEK = 7 * 24 * 60 * 60 * 1000;
const JWT = { issuer: "last-lantern", audience: "last-lantern-client" };
const email = z
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
const password = z
  .string()
  .min(10)
  .refine((value) => Buffer.byteLength(value) <= 72);
const credentials = z.object({ email, password });
const tokenBody = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) });
const accountFields = { id: true, email: true, verifiedAt: true } as const;
const token = () => randomBytes(32).toString("hex");
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

class AuthError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export function accountAuth(
  db: PrismaClient,
  secret: Uint8Array,
  mail: Mail,
  requestLimit = 30,
) {
  const router = Router();
  const dummyHash = hash(token(), 12);
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: requestLimit,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: "rate_limited" },
    }),
  );
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  async function access(accountId: string, sessionId: string) {
    return new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(accountId)
      .setIssuer(JWT.issuer)
      .setAudience(JWT.audience)
      .setIssuedAt()
      .setExpirationTime("15m")
      .sign(secret);
  }

  async function authenticate(authorization?: string) {
    if (!authorization?.startsWith("Bearer "))
      throw new AuthError(401, "unauthorized");
    const payload = await jwtVerify(authorization.slice(7), secret, {
      ...JWT,
      algorithms: ["HS256"],
    }).then(
      (result) => result.payload,
      () => {
        throw new AuthError(401, "unauthorized");
      },
    );
    if (!payload.sub || typeof payload.sid !== "string")
      throw new AuthError(401, "unauthorized");
    const session = await db.session.findFirst({
      where: {
        id: payload.sid,
        accountId: payload.sub,
        expiresAt: { gt: new Date() },
      },
      include: { account: { select: accountFields } },
    });
    if (!session) throw new AuthError(401, "unauthorized");
    return { account: session.account, sessionId: session.id };
  }

  async function openSession(account: {
    id: string;
    email: string | null;
    verifiedAt: Date | null;
  }) {
    const refreshToken = token();
    const session = await db.session.create({
      data: {
        accountId: account.id,
        refreshHash: digest(refreshToken),
        expiresAt: new Date(Date.now() + WEEK),
      },
    });
    return {
      account,
      accessToken: await access(account.id, session.id),
      refreshToken,
    };
  }

  async function grant(
    account: { id: string; email: string | null },
    kind: Grant,
  ) {
    if (!account.email) return;
    const value = token();
    await db.emailGrant.create({
      data: {
        id: digest(value),
        accountId: account.id,
        kind,
        expiresAt: new Date(
          Date.now() + (kind === "reset" ? 30 * 60_000 : 24 * 60 * 60_000),
        ),
      },
    });
    await mail(account.email, kind, value);
  }

  router.post("/register", async (req, res) => {
    const input = credentials.parse(req.body);
    const passwordHash = await hash(input.password, 12);
    const account = await db.account.create({
      data: { email: input.email, passwordHash },
      select: accountFields,
    });
    await grant(account, "verify");
    res.status(201).json(await openSession(account));
  });

  router.post("/guest", async (_req, res) => {
    const account = await db.account.create({
      data: {},
      select: accountFields,
    });
    res.status(201).json(await openSession(account));
  });

  router.post("/upgrade", async (req, res) => {
    const { account } = await authenticate(req.get("Authorization"));
    const input = credentials.parse(req.body);
    const passwordHash = await hash(input.password, 12);
    const updated = await db.account.updateMany({
      where: { id: account.id, email: null },
      data: { email: input.email, passwordHash },
    });
    if (!updated.count) throw new AuthError(409, "already_registered");
    const registered = await db.account.findUniqueOrThrow({
      where: { id: account.id },
      select: accountFields,
    });
    await grant(registered, "verify");
    res.json({ account: registered });
  });

  router.post("/login", async (req, res) => {
    const input = credentials.parse(req.body);
    const found = await db.account.findUnique({
      where: { email: input.email },
    });
    const valid = await compare(
      input.password,
      found?.passwordHash ?? (await dummyHash),
    );
    if (!found?.passwordHash || !valid)
      throw new AuthError(401, "invalid_credentials");
    const { id, email, verifiedAt } = found;
    res.json(await openSession({ id, email, verifiedAt }));
  });

  router.post("/refresh", async (req, res) => {
    const oldHash = digest(tokenBody.parse(req.body).token);
    const refreshToken = token();
    const session = await db.$transaction(async (tx) => {
      const found = await tx.session.findUnique({
        where: { refreshHash: oldHash },
        include: { account: { select: accountFields } },
      });
      if (!found || found.expiresAt <= new Date())
        throw new AuthError(401, "invalid_refresh");
      const replaced = await tx.session.updateMany({
        where: { id: found.id, refreshHash: oldHash },
        data: { refreshHash: digest(refreshToken) },
      });
      if (!replaced.count) throw new AuthError(401, "invalid_refresh");
      return found;
    });
    res.json({
      account: session.account,
      accessToken: await access(session.accountId, session.id),
      refreshToken,
    });
  });

  router.post("/logout", async (req, res) => {
    const session = await authenticate(req.get("Authorization"));
    await db.session.deleteMany({ where: { id: session.sessionId } });
    res.sendStatus(204);
  });

  router.get("/me", async (req, res) => {
    const { account } = await authenticate(req.get("Authorization"));
    res.json({ account });
  });

  router.post("/request-verification", async (req, res) => {
    const { account } = await authenticate(req.get("Authorization"));
    if (!account.verifiedAt) await grant(account, "verify");
    res.sendStatus(204);
  });

  router.post("/forgot-password", async (req, res) => {
    const input = z.object({ email }).parse(req.body);
    const account = await db.account.findUnique({
      where: { email: input.email },
      select: accountFields,
    });
    if (account) await grant(account, "reset");
    res.sendStatus(204);
  });

  async function redeem(value: string, kind: Grant, passwordHash?: string) {
    await db.$transaction(async (tx) => {
      const id = digest(value);
      const found = await tx.emailGrant.findUnique({ where: { id } });
      if (!found || found.kind !== kind || found.expiresAt <= new Date())
        throw new AuthError(400, "invalid_grant");
      const consumed = await tx.emailGrant.deleteMany({ where: { id } });
      if (!consumed.count) throw new AuthError(400, "invalid_grant");
      await tx.account.update({
        where: { id: found.accountId },
        data: kind === "verify" ? { verifiedAt: new Date() } : { passwordHash },
      });
      await tx.emailGrant.deleteMany({
        where: { accountId: found.accountId, kind },
      });
      if (kind === "reset")
        await tx.session.deleteMany({ where: { accountId: found.accountId } });
    });
  }

  router.post("/verify-email", async (req, res) => {
    await redeem(tokenBody.parse(req.body).token, "verify");
    res.sendStatus(204);
  });

  router.post("/reset-password", async (req, res) => {
    const input = tokenBody.extend({ password }).parse(req.body);
    await redeem(input.token, "reset", await hash(input.password, 12));
    res.sendStatus(204);
  });

  function handleError(
    error: unknown,
    _req: Request,
    res: Response,
    next: (error: unknown) => void,
  ) {
    if (error instanceof AuthError)
      res.status(error.status).json({ error: error.code });
    else if (error instanceof z.ZodError)
      res.status(400).json({ error: "invalid_input" });
    else if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      res.status(409).json({ error: "email_in_use" });
    else next(error);
  }
  router.use(handleError);
  return { router, authenticate };
}
