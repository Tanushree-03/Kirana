import { shopRoute } from "@/app/api/_lib/session";
import { publicCustomer, publicEntry } from "@/app/api/_lib/records";
import { json } from "@/app/api/_lib/http";

export const GET = shopRoute(async ({ customers, entries, ownerId }) => {
  const filter = { ownerId };
  const [people, history] = await Promise.all([
    customers.find(filter).sort({ name: 1 }).toArray(),
    entries.find(filter).sort({ date: -1, _id: -1 }).toArray(),
  ]);
  return json({ customers: people.map(publicCustomer), entries: history.map(publicEntry) });
});
