"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addCustomer } from "./actions";

const inputClass =
  "w-full rounded-lg border border-stone-400 bg-white px-3 py-2.5 text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800";

export default function NewCustomerPage() {
  const [message, formAction, saving] = useActionState(addCustomer, "");

  return (
    <main className="min-h-screen bg-stone-100 px-5 py-12 text-stone-900">
      <section className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <Link
          href="/customers"
          className="text-sm font-semibold text-emerald-800 underline underline-offset-4"
        >
          Back to customers
        </Link>

        <h1 className="mt-5 text-3xl font-bold">Add customer</h1>

        <form action={formAction} className="mt-6 space-y-5">
          <label className="block">
            <span className="mb-1.5 block font-medium">Name</span>
            <input name="name" className={inputClass} required />
          </label>

          <label className="block">
            <span className="mb-1.5 block font-medium">Phone</span>
            <input
              name="phone"
              type="tel"
              pattern="[0-9]{10}"
              aria-describedby="phone-help"
              className={inputClass}
              required
            />
            <span
              id="phone-help"
              className="mt-1.5 block text-sm text-stone-600"
            >
              Enter a 10-digit number.
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-emerald-800 px-4 py-3 font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save customer"}
          </button>

          {message && (
            <p role="status" className="text-sm text-red-700">
              {message}
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
