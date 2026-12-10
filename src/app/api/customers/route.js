import { shopRoute } from "@/app/api/_lib/session";
import { ObjectId } from "@/app/api/_lib/database";
import { insertOnce, isId, publicCustomer, trim } from "@/app/api/_lib/records";
import { invalid, json } from "@/app/api/_lib/http";

export const GET = shopRoute(async ({ customers, ownerId }) => {
  const people = await customers.find({ ownerId }).sort({ name: 1 }).toArray();
  return json(people.map(publicCustomer));
});

export const POST = shopRoute(async ({ customers, ownerId, body }) => {
  const { id } = body;
  const name = trim(body.name);
  const phone = trim(body.phone).replace(/^[+]91\s?/, "").replace(/[\s-]/g, "");
  if (!isId(id) || !name || name.length > 100 || !/^\d{10}$/.test(phone)) {
    return invalid("Enter a name and a 10-digit phone number.");
  }
  const record = { _id: new ObjectId(id), ownerId, name, phone, createdAt: new Date() };
  if (!await insertOnce(customers, record)) return json({ message: "Customer ID conflict." }, 409);
  return json(publicCustomer(record), 201);
}, { write: true });
