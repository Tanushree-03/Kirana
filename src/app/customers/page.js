import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDatabase } from "../lib/mongodb";

async function CustomerList() {
  await connection();
  const database = await getDatabase();
  const customers = await database
    .collection("customers")
    .find()
    .sort({ name: 1 })
    .toArray();

  if (customers.length === 0) {
    return <p className="text-stone-600">No customers yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {customers.map((customer) => {
        const id = customer._id.toString();

        return (
          <li key={id}>
            <Link
              href={`/customers/${id}`}
              className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 hover:border-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              <span>
                <span className="block font-semibold">{customer.name}</span>
                <span className="mt-1 block text-sm text-stone-600">
                  {customer.phone}
                </span>
              </span>
              <span aria-hidden="true" className="text-emerald-800">→</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function CustomersPage() {
  return (
    <main className="min-h-screen bg-stone-100 px-5 py-12 text-stone-900">
      <section className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-semibold text-emerald-800 underline">
          Home
        </Link>

        <header className="mb-6 mt-5 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold">Customers</h1>
          <Link
            href="/customers/new"
            className="rounded-lg bg-emerald-800 px-4 py-2.5 font-semibold text-white hover:bg-emerald-900"
          >
            Add customer
          </Link>
        </header>

        <Suspense fallback={<p>Loading customers…</p>}>
          <CustomerList />
        </Suspense>
      </section>
    </main>
  );
}