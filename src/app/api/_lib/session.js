import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { database, ObjectId } from "./database";
import { isId, publicUser } from "./records";
import { invalid, json, readJson, route } from "./http";

const COOKIE = "kirana_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const JWT_OPTIONS = { issuer: "kirana", audience: "kirana-shop", algorithms: ["HS256"] };
const attempts = new Map();
let dummyHash;

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || Buffer.byteLength(value) < 32) {
    throw new Error("Set a JWT_SECRET of at least 32 bytes in .env.local.");
  }
  return value;
}

function cookieOptions() {
  return { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", path: "/" };
}

function startSession(user, status = 200) {
  const token = jwt.sign({}, secret(), {
    algorithm: "HS256", issuer: JWT_OPTIONS.issuer, audience: JWT_OPTIONS.audience,
    subject: String(user._id), expiresIn: SESSION_SECONDS,
  });
  const response = json({ user: publicUser(user), expiresAt: jwt.decode(token).exp * 1000 }, status);
  response.cookies.set(COOKIE, token, { ...cookieOptions(), maxAge: SESSION_SECONDS });
  return response;
}

export function endSession() {
  const response = json({ ok: true });
  response.cookies.set(COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}

export function shopRoute(handler, { write = false } = {}) {
  return route(async (request, context) => {
    const body = write ? await readJson(request) : undefined;
    const signingSecret = secret();
    let payload;
    try {
      payload = jwt.verify(request.cookies.get(COOKIE)?.value, signingSecret, JWT_OPTIONS);
    } catch {
      return json({ message: "Sign in to continue." }, 401);
    }
    if (!isId(payload.sub)) return json({ message: "Sign in to continue." }, 401);
    const requestedShop = request.headers.get("X-Kirana-Shop");
    if (requestedShop && requestedShop !== payload.sub) {
      return json({ message: "The signed-in shop changed." }, 412);
    }
    const ownerId = new ObjectId(payload.sub);
    const collections = await database();
    const user = await collections.users.findOne({ _id: ownerId }, { projection: { passwordHash: 0 } });
    if (!user) return json({ message: "Sign in to continue." }, 401);
    const session = { user: publicUser(user), expiresAt: payload.exp * 1000 };
    return handler({ ...collections, ownerId, session, body, params: await context.params });
  });
}

function rateLimited(email) {
  const now = Date.now();
  for (const [key, attempt] of attempts) {
    if (attempt.until <= now) attempts.delete(key);
  }
  for (const [key, limit] of [[null, 120], [email, 20]]) {
    const attempt = attempts.get(key) ?? { count: 0, until: now + 60_000 };
    if (attempt.count >= limit) return true;
    attempt.count++;
    attempts.set(key, attempt);
  }
  return false;
}

function authRoute(handler) {
  return route(async (request) => {
    const body = await readJson(request);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (rateLimited(email.slice(0, 254))) {
      const response = json({ message: "Try again in one minute." }, 429);
      response.headers.set("Retry-After", "60");
      return response;
    }
    secret();
    const { users } = await database();
    return handler({ body, email, users });
  });
}

export const signup = authRoute(async ({ body, email, users }) => {
  const shop = typeof body.shop === "string" ? body.shop.trim() : "";
  const { password } = body;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !shop || shop.length > 80) {
    return invalid("Enter a shop name and a valid email.");
  }
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    return invalid("Use at least 8 characters and no more than 72 bytes for your password.");
  }
  const user = { _id: new ObjectId(), email, shop, passwordHash: await bcrypt.hash(password, 12), createdAt: new Date() };
  try {
    await users.insertOne(user);
  } catch (error) {
    if (error.code !== 11000) throw error;
    return json({ message: "An account already uses that email." }, 409);
  }
  return startSession(user, 201);
});

export const login = authRoute(async ({ body, email, users }) => {
  const { password } = body;
  const user = email.length <= 254 && await users.findOne({ email });
  if (typeof password !== "string" || Buffer.byteLength(password) > 72) {
    return json({ message: "Email or password is incorrect." }, 401);
  }
  const hash = user?.passwordHash ?? await (dummyHash ??= bcrypt.hash(randomBytes(32).toString("hex"), 12));
  const matches = await bcrypt.compare(password, hash);
  if (!user || !matches) return json({ message: "Email or password is incorrect." }, 401);
  return startSession(user);
});
