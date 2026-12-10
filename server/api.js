const { randomBytes } = require("node:crypto");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const COOKIE = "kirana_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const JWT_OPTIONS = { issuer: "kirana", audience: "kirana-shop", algorithms: ["HS256"] };
const ObjectId = mongoose.Types.ObjectId;
const isId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/.test(value);
const trim = (value) => typeof value === "string" ? value.trim() : "";
const invalid = (res, message) => res.status(400).json({ message });

function publicUser(record) {
  return { id: String(record._id), shop: record.shop, email: record.email, upi: record.upi || "" };
}

function publicCustomer(record) {
  return { id: String(record._id), name: record.name, phone: record.phone };
}

function publicEntry(record) {
  const { type, amountPaise, date, note } = record;
  return { id: String(record._id), customerId: String(record.customerId), type, amountPaise, date, note };
}

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

async function insertOnce(collection, record) {
  try {
    await collection.insertOne(record);
    return true;
  } catch (error) {
    if (error.code !== 11000) throw error;
    const existing = await collection.findOne({ _id: record._id, ownerId: record.ownerId });
    return !!existing && Object.entries(record).every(([key, value]) =>
      key === "createdAt" || String(value) === String(existing[key])
    );
  }
}

async function createApi() {
  const secret = process.env.JWT_SECRET;
  if (!process.env.MONGODB_URI || !secret || Buffer.byteLength(secret) < 32) {
    throw new Error("Set MONGODB_URI and a JWT_SECRET of at least 32 bytes in .env.local or the process environment.");
  }
  const connection = await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB || "kirana",
    serverSelectionTimeoutMS: 5000,
  });
  const db = connection.connection.db;
  const users = db.collection("users");
  const customers = db.collection("customers");
  const entries = db.collection("ledgerEntries");
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    customers.createIndex({ ownerId: 1, name: 1 }),
    entries.createIndex({ ownerId: 1, customerId: 1, date: -1 }),
  ]);

  const api = express.Router();
  const attempts = new Map();
  const dummyHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
  const cookieOptions = {
    httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", path: "/",
  };
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (["POST", "PATCH", "DELETE"].includes(req.method)
        && (req.get("sec-fetch-site") === "cross-site" || !req.is("application/json"))) {
      return res.status(415).json({ message: "Send a same-origin JSON request." });
    }
    next();
  });
  api.use(express.json({ limit: "16kb" }));

  function throttle(req, res, next) {
    const now = Date.now();
    for (const [ip, attempt] of attempts) {
      if (attempt.until <= now) attempts.delete(ip);
    }
    const ip = req.ip;
    const attempt = attempts.get(ip) || { count: 0, until: now + 60_000 };
    if (++attempt.count > 20 || (!attempts.has(ip) && attempts.size >= 10_000)) {
      return res.set("Retry-After", "60").status(429).json({ message: "Try again in one minute." });
    }
    attempts.set(ip, attempt);
    next();
  }

  function startSession(res, user, status = 200) {
    const token = jwt.sign({}, secret, {
      algorithm: "HS256", issuer: JWT_OPTIONS.issuer, audience: JWT_OPTIONS.audience,
      subject: String(user._id), expiresIn: SESSION_SECONDS,
    });
    res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS * 1000 });
    res.status(status).json({ user: publicUser(user), expiresAt: jwt.decode(token).exp * 1000 });
  }

  api.get("/health", (_req, res) => res.json({ status: "ok" }));
  api.get("/db-check", async (_req, res) => {
    try {
      await db.command({ ping: 1 });
      res.json({ database: "connected" });
    } catch {
      res.status(503).json({ database: "unavailable" });
    }
  });
  api.post("/auth/signup", throttle, async (req, res) => {
    const email = trim(req.body?.email).toLowerCase();
    const shop = trim(req.body?.shop);
    const password = req.body?.password;
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !shop || shop.length > 80) {
      return invalid(res, "Enter a shop name and a valid email.");
    }
    if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
      return invalid(res, "Use at least 8 characters and no more than 72 bytes for your password.");
    }
    const user = { _id: new ObjectId(), email, shop, passwordHash: await bcrypt.hash(password, 12), createdAt: new Date() };
    try {
      await users.insertOne(user);
    } catch (error) {
      if (error.code !== 11000) throw error;
      return res.status(409).json({ message: "An account already uses that email." });
    }
    startSession(res, user, 201);
  });
  api.post("/auth/login", throttle, async (req, res) => {
    const email = trim(req.body?.email).toLowerCase();
    const password = req.body?.password;
    const user = email.length <= 254 && await users.findOne({ email });
    const matches = typeof password === "string" && Buffer.byteLength(password) <= 72
      && await bcrypt.compare(password, user?.passwordHash || dummyHash);
    if (!user || !matches) return res.status(401).json({ message: "Email or password is incorrect." });
    startSession(res, user);
  });

  api.use(async (req, res, next) => {
    const token = req.headers.cookie?.split(";").map((part) => part.trim())
      .find((part) => part.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
    let payload;
    try {
      payload = jwt.verify(token, secret, JWT_OPTIONS);
    } catch {
      return res.status(401).json({ message: "Sign in to continue." });
    }
    if (!isId(payload.sub)) return res.status(401).json({ message: "Sign in to continue." });
    if (req.get("X-Kirana-Shop") && req.get("X-Kirana-Shop") !== payload.sub) {
      return res.status(412).json({ message: "The signed-in shop changed." });
    }
    const ownerId = new ObjectId(payload.sub);
    const user = await users.findOne({ _id: ownerId }, { projection: { passwordHash: 0 } });
    if (!user) return res.status(401).json({ message: "Sign in to continue." });
    req.ownerId = ownerId;
    req.session = { user: publicUser(user), expiresAt: payload.exp * 1000 };
    next();
  });

  api.get("/auth/session", (req, res) => res.json(req.session));
  api.post("/auth/logout", (_req, res) => res.clearCookie(COOKIE, cookieOptions).json({ ok: true }));
  api.patch("/settings", async (req, res) => {
    const upi = trim(req.body?.upi);
    if (upi && !/^[a-z0-9._-]{2,100}@[a-z0-9.-]{2,40}$/i.test(upi)) {
      return invalid(res, "Enter a UPI ID such as shop@bank.");
    }
    await users.updateOne({ _id: req.ownerId }, { $set: { upi } });
    res.json({ ...req.session, user: { ...req.session.user, upi } });
  });
  api.get("/ledger", async (req, res) => {
    const filter = { ownerId: req.ownerId };
    const [people, history] = await Promise.all([
      customers.find(filter).sort({ name: 1 }).toArray(),
      entries.find(filter).sort({ date: -1, _id: -1 }).toArray(),
    ]);
    res.json({ customers: people.map(publicCustomer), entries: history.map(publicEntry) });
  });
  api.get("/dashboard", async (req, res) => {
    const month = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date()).slice(0, 7);
    const [people, totals] = await Promise.all([
      customers.find({ ownerId: req.ownerId }).toArray(),
      entries.aggregate([
        { $match: { ownerId: req.ownerId } },
        { $group: {
          _id: "$customerId",
          balancePaise: { $sum: { $cond: [
            { $eq: ["$type", "credit"] }, "$amountPaise", { $multiply: ["$amountPaise", -1] },
          ] } },
          collectedPaise: { $sum: { $cond: [
            { $and: [{ $eq: ["$type", "payment"] }, { $eq: [{ $substrBytes: ["$date", 0, 7] }, month] }] },
            "$amountPaise", 0,
          ] } },
        } },
      ]).toArray(),
    ]);
    const byId = new Map(totals.map((total) => [String(total._id), total]));
    const owing = people.map((record) => ({
      ...publicCustomer(record), balancePaise: byId.get(String(record._id))?.balancePaise || 0,
    })).filter(({ balancePaise }) => balancePaise > 0)
      .sort((a, b) => b.balancePaise - a.balancePaise || a.name.localeCompare(b.name));
    res.json({
      pendingPaise: owing.reduce((sum, customer) => sum + customer.balancePaise, 0),
      collectedPaise: totals.reduce((sum, total) => sum + total.collectedPaise, 0),
      customerCount: people.length, owingCount: owing.length, topCustomers: owing.slice(0, 5),
    });
  });
  api.get("/customers", async (req, res) => {
    const people = await customers.find({ ownerId: req.ownerId }).sort({ name: 1 }).toArray();
    res.json(people.map(publicCustomer));
  });
  api.post("/customers", async (req, res) => {
    const { id } = req.body || {};
    const name = trim(req.body?.name);
    const phone = trim(req.body?.phone).replace(/^[+]91\s?/, "").replace(/[\s-]/g, "");
    if (!isId(id) || !name || name.length > 100 || !/^\d{10}$/.test(phone)) {
      return invalid(res, "Enter a name and a 10-digit phone number.");
    }
    const record = { _id: new ObjectId(id), ownerId: req.ownerId, name, phone, createdAt: new Date() };
    if (!await insertOnce(customers, record)) return res.status(409).json({ message: "Customer ID conflict." });
    res.status(201).json(publicCustomer(record));
  });

  api.use("/customers/:id", async (req, res, next) => {
    if (!isId(req.params.id)) return res.status(404).json({ message: "Customer not found." });
    const customer = await customers.findOne({ _id: new ObjectId(req.params.id), ownerId: req.ownerId });
    if (!customer) return res.status(404).json({ message: "Customer not found." });
    req.customer = customer;
    next();
  });
  api.get("/customers/:id", (req, res) => res.json(publicCustomer(req.customer)));
  api.get("/customers/:id/entries", async (req, res) => {
    const history = await entries.find({ ownerId: req.ownerId, customerId: req.customer._id }).sort({ date: -1, _id: -1 }).toArray();
    res.json(history.map(publicEntry));
  });
  api.post("/customers/:id/entries", async (req, res) => {
    const { id, type, amountPaise, date } = req.body || {};
    const note = trim(req.body?.note);
    if (!isId(id) || !["credit", "payment"].includes(type) || !Number.isSafeInteger(amountPaise)
        || amountPaise <= 0 || amountPaise > 1_000_000_000 || typeof date !== "string"
        || !validDate(date) || note.length > 500) {
      return invalid(res, "Enter a valid amount, date, and note of up to 500 characters.");
    }
    const record = { _id: new ObjectId(id), ownerId: req.ownerId, customerId: req.customer._id,
      type, amountPaise, date, note, createdAt: new Date() };
    if (!await insertOnce(entries, record)) return res.status(409).json({ message: "Ledger entry ID conflict." });
    res.status(201).json(publicEntry(record));
  });
  api.use((_req, res) => res.status(404).json({ message: "Endpoint not found." }));
  api.use((error, _req, res, _next) => {
    if (error.status === 400 || error.status === 413) return res.status(error.status).json({ message: "Invalid request body." });
    console.error("API request failed:", error.name);
    res.status(503).json({ message: "Service temporarily unavailable." });
  });
  return api;
}

module.exports = { createApi };
