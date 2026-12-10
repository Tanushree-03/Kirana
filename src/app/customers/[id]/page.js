import mongoose from "mongoose";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDatabase } from "../../lib/mongodb";
import CustomerLedger from "./CustomerLedger";

async function CustomerDetails({ params }) {
  const { id } = await params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    notFound();
  }

  const database = await getDatabase();
  const record = await database.collection("customers").findOne({
    _id: new mongoose.Types.ObjectId(id),
  });

  if (!record) {
    notFound();
  }

  const customer = {
    id,
    name: record.name,
    phone: record.phone,
  };

const entries = await database
  .collection("ledgerEntries")
  .find({ customerId: record._id })
  .sort({ date: -1, _id: -1 })
  .toArray();

const initialEntries = entries.map((entry) => ({
  id: entry._id.toString(),
  type: entry.type,
  amountPaise: entry.amountPaise,
  date: entry.date,
  note: entry.note,
}));

return (
  <CustomerLedger key={id} customer={customer} initialEntries={initialEntries} />
);}

export default function CustomerPage({ params }) {
  return (
    <Suspense fallback={<p>Loading ledger…</p>}>
      <CustomerDetails params={params} />
    </Suspense>
  );
}