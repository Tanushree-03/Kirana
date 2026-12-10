import { useState } from "react";
import { Icon } from "./Icon";
import { shopDate } from "../_lib/format";
import { newId } from "../_lib/browser-store";

export function EntryForm({ customer, save }) {
  const [type, setType] = useState("credit");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const amount = data.get("amount").trim();
    if (!/^\d+(\.\d{1,2})?$/.test(amount)) return setError("Enter an amount with up to two decimal places.");
    const [rupees, fraction = ""] = amount.split(".");
    const amountPaise = Number(rupees + fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 1 || amountPaise > 1_000_000_000) {
      return setError("Enter an amount from ₹0.01 to ₹1,00,00,000.");
    }
    try {
      save("entry", { id: newId(), customerId: customer.id, type, amountPaise, date: data.get("date"), note: data.get("note").trim() });
      form.reset();
      setError("");
      setMessage("Entry saved on this device.");
    } catch {
      setError("Could not save on this device. Check that browser storage is available.");
    }
  }
  return <section className="panel form-panel"><h2>Record transaction</h2>
    <form className="form" onSubmit={submit}>
      <fieldset className="segmented"><legend className="sr-only">Transaction type</legend>
        <button type="button" aria-pressed={type === "credit"} onClick={() => setType("credit")}>Credit given</button>
        <button type="button" aria-pressed={type === "payment"} onClick={() => setType("payment")}>Payment received</button></fieldset>
      <label>Amount (₹)<input name="amount" inputMode="decimal" placeholder="0.00" required maxLength={12} /></label>
      <label>Date<input name="date" type="date" defaultValue={shopDate()} required /></label>
      <label>Note <span className="muted">(optional)</span><textarea name="note" rows={2} maxLength={500} placeholder="e.g. Groceries" /></label>
      {error ? <p className="error" role="alert">{error}</p> : message && <p className="muted" role="status">{message}</p>}
      <button className="primary">Save {type === "credit" ? "credit" : "payment"} <Icon name="plus" size={17} /></button>
    </form>
  </section>;
}
