import { Icon } from "./Icon";
import { initials, money } from "../_lib/format";

export function CustomerRow({ customer, balance }) {
  return <a className="customer-row" href={`#customer/${customer.id}`}>
    <span className="avatar">{initials(customer.name)}</span>
    <span className="row-name"><strong>{customer.name}</strong><small>{customer.phone}</small></span>
    <strong className="row-amount">{money(Math.abs(balance))}{balance < 0 && <small> advance</small>}</strong>
    <Icon name="arrow" size={16} />
  </a>;
}

export function Stat({ icon, label, value, detail }) {
  return <div className="stat"><span className="stat-icon"><Icon name={icon} /></span>
    <div className="stat-label">{label}</div><strong>{value}</strong><small>{detail}</small></div>;
}

export function Empty({ icon = "book", children }) {
  return <div className="empty"><span className="stat-icon"><Icon name={icon} /></span><p>{children}</p></div>;
}

export function EntryRow({ entry, name }) {
  const payment = entry.type === "payment";
  const date = new Date(entry.date + "T00:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  return <div className="entry-row">
    <span className={payment ? "entry-icon payment" : "entry-icon credit"}><Icon name={payment ? "down" : "up"} size={17} /></span>
    <span className="row-name"><strong>{name || (payment ? "Payment received" : "Credit given")}</strong>
      <small>{date}{name ? payment ? " · Payment" : " · Credit" : ""}{entry.note && " · " + entry.note}</small></span>
    <strong className={payment ? "payment-text row-amount" : "row-amount"}>{payment ? "−" : "+"}{money(entry.amountPaise)}</strong>
  </div>;
}
