import mongoose from "mongoose";

export const ObjectId = mongoose.Types.ObjectId;

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI in .env.local.");

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || "kirana",
    serverSelectionTimeoutMS: 5000,
  });
  const db = mongoose.connection.db;
  const users = db.collection("users");
  const customers = db.collection("customers");
  const entries = db.collection("ledgerEntries");
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    customers.createIndex({ ownerId: 1, name: 1 }),
    entries.createIndex({ ownerId: 1, customerId: 1, date: -1 }),
  ]);
  return { db, users, customers, entries };
}

export function database() {
  globalThis.kiranaDatabase ??= connect().catch((error) => {
    delete globalThis.kiranaDatabase;
    throw error;
  });
  return globalThis.kiranaDatabase;
}
