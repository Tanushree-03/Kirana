import { ObjectId } from "./database";

export const isId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/.test(value);
export const trim = (value) => typeof value === "string" ? value.trim() : "";

export function publicUser(record) {
  return { id: String(record._id), shop: record.shop, email: record.email, upi: record.upi || "" };
}

export function publicCustomer(record) {
  return { id: String(record._id), name: record.name, phone: record.phone };
}

export function publicEntry(record) {
  const { type, amountPaise, date, note } = record;
  return { id: String(record._id), customerId: String(record.customerId), type, amountPaise, date, note };
}

export function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export async function insertOnce(collection, record) {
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

export function findCustomer(customers, ownerId, id) {
  if (!isId(id)) return null;
  return customers.findOne({ _id: new ObjectId(id), ownerId });
}
