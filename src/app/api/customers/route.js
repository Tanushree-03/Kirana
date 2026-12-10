import { getDatabase } from "../../lib/mongodb";
export async function GET() {
  const database = await getDatabase();
  const customers = await database.collection("customers").find().toArray();

  return Response.json(
    customers.map((customer) => ({
      id: customer._id.toString(),
      name: customer.name,
      phone: customer.phone,
    })),
  );
}
