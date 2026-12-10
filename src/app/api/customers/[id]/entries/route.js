import { shopRoute } from "@/app/api/_lib/session";
import { ObjectId } from "@/app/api/_lib/database";
import { findCustomer, insertOnce, isId, publicEntry, trim, validDate } from "@/app/api/_lib/records";
import { invalid, json } from "@/app/api/_lib/http";

export const GET = shopRoute(async ({ customers, entries, ownerId, params }) => {
  const customer = await findCustomer(customers, ownerId, params.id);
  if (!customer) return json({ message: "Customer not found." }, 404);
  const history = await entries.find({ ownerId, customerId: customer._id }).sort({ date: -1, _id: -1 }).toArray();
  return json(history.map(publicEntry));
});

export const POST = shopRoute(async ({ customers, entries, ownerId, params, body }) => {
  const customer = await findCustomer(customers, ownerId, params.id);
  if (!customer) return json({ message: "Customer not found." }, 404);
  const { id, type, amountPaise, date } = body;
  const note = trim(body.note);
  if (!isId(id) || !["credit", "payment"].includes(type) || !Number.isSafeInteger(amountPaise)
      || amountPaise <= 0 || amountPaise > 1_000_000_000 || typeof date !== "string"
      || !validDate(date) || note.length > 500) {
    return invalid("Enter a valid amount, date, and note of up to 500 characters.");
  }
  const record = { _id: new ObjectId(id), ownerId, customerId: customer._id,
    type, amountPaise, date, note, createdAt: new Date() };
  if (!await insertOnce(entries, record)) return json({ message: "Ledger entry ID conflict." }, 409);
  return json(publicEntry(record), 201);
}, { write: true });
