import { useState } from "react";
import { Icon } from "./Icon";
import { Empty, EntryRow, Stat } from "./LedgerUI";
import { EntryForm } from "./EntryForm";
import { money } from "../_lib/format";

export function CustomerLedger({ customer, entries, balance, user, save }) {
  const [reminder, setReminder] = useState(false);
  if (!customer) return <><a className="back" href="#customers"><Icon name="back" /> Back to customers</a><Empty>Customer not found.</Empty></>;
  const upi = "upi://pay?" + new URLSearchParams({
    pa: user.upi, pn: user.shop, am: (Math.max(balance, 0) / 100).toFixed(2), cu: "INR", tn: "Udhaar payment",
  });
  const message = `Hi ${customer.name}, a friendly reminder that ${money(balance)} is pending at ${user.shop}. You can pay using this UPI link: ${upi}\nThank you!`;
  return <>
    <a className="back" href="#customers"><Icon name="back" size={15} /> Back to customers</a>
    <div className="page-heading"><div><h1>{customer.name}</h1><p className="muted">{customer.phone}</p></div>
      {balance > 0 && <button className="secondary" onClick={() => setReminder(!reminder)} aria-expanded={reminder}><Icon name="send" size={17} /> Payment reminder</button>}</div>
    {reminder && balance > 0 && <section className="panel reminder">
      <h2>Payment reminder</h2>
      {user.upi ? <><textarea aria-label="Reminder message" rows={4} value={message} readOnly />
        <div className="button-row"><a className="primary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/91${customer.phone}?text=${encodeURIComponent(message)}`}>Open WhatsApp</a>
          <a className="secondary" href={`sms:+91${customer.phone}?body=${encodeURIComponent(message)}`}>Open SMS</a></div></> :
        <p>Add your UPI ID in <a className="text-button" href="#settings">Settings</a> to include a payment link.</p>}
    </section>}
    <div className="stats customer-stats"><Stat icon="wallet" label={balance < 0 ? "Customer advance" : "Current balance"}
      value={money(Math.abs(balance))} detail={balance > 0 ? "Amount to collect" : balance < 0 ? "Paid ahead" : "Settled"} />
      <Stat icon="up" label="Credit given" value={money(entries.filter((entry) => entry.type === "credit").reduce((sum, entry) => sum + entry.amountPaise, 0))} detail="All time" />
      <Stat icon="down" label="Payments received" value={money(entries.filter((entry) => entry.type === "payment").reduce((sum, entry) => sum + entry.amountPaise, 0))} detail="All time" /></div>
    <div className="dashboard-grid ledger-grid">
      <section className="panel"><div className="panel-heading"><div><h2>Transaction history</h2><p className="muted">{entries.length} entries</p></div></div>
        {entries.length ? entries.map((entry) => <EntryRow key={entry.id} entry={entry} />) : <Empty>No transactions recorded for this customer.</Empty>}
      </section>
      <EntryForm customer={customer} save={save} />
    </div>
  </>;
}
