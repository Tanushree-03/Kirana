"use client";

import { useActionState } from "react";
import { saveLedgerEntry } from "./actions";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export default function CustomerLedger({ customer, initialEntries }) {
  const [result, formAction, saving] = useActionState(
    saveLedgerEntry.bind(null, customer.id),
    { ok: false, message: "" },
  );

  const balancePaise = initialEntries.reduce((total, entry) => {
    if (entry.type === "credit") {
      return total + entry.amountPaise;
    }

    return total - entry.amountPaise;
  }, 0);

  return (
    <main>
      <h1>{customer.name}</h1>
      <p>Phone: {customer.phone}</p>
      <p>Current balance: {currency.format(balancePaise / 100)}</p>

      <h2>Record a ledger entry</h2>
      <form action={formAction}>
        <p>
          <label>
            Entry type{" "}
            <select name="type" defaultValue="credit">
              <option value="credit">Credit given</option>
              <option value="payment">Payment received</option>
            </select>
          </label>
        </p>

        <p>
          <label>
            Amount (₹){" "}
            <input
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              required
            />
          </label>
        </p>

        <p>
          <label>
            Date <input name="date" type="date" required />
          </label>
        </p>

        <p>
          <label>
            Note <textarea name="note" />
          </label>
        </p>

        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save entry"}
        </button>
        {result.message && <p role="status">{result.message}</p>}
      </form>

      <h2>Ledger history</h2>
      {initialEntries.length === 0 ? (
        <p>No ledger entries yet.</p>
      ) : (
        <ul>
          {initialEntries.map((entry) => (
            <li key={entry.id}>
              {entry.date} · {entry.type === "credit" ? "Credit" : "Payment"} ·{" "}
              {currency.format(entry.amountPaise / 100)} · {entry.note}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
