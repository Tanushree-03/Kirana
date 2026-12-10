import { shopRoute } from "@/app/api/_lib/session";
import { findCustomer, publicCustomer } from "@/app/api/_lib/records";
import { json } from "@/app/api/_lib/http";

export const GET = shopRoute(async ({ customers, ownerId, params }) => {
  const customer = await findCustomer(customers, ownerId, params.id);
  if (!customer) return json({ message: "Customer not found." }, 404);
  return json(publicCustomer(customer));
});
