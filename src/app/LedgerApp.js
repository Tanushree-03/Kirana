"use client";

import { useEffect, useState } from "react";
import { money, newId, shopDate } from "./ledger-store";
import { useLedger } from "./use-ledger";

const paths = {
  book: "M5 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1 0-4h14M6 4a2 2 0 0 0-2 2v12M9 4v12m3-8h5m-5 4h5",
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  settings: "M4 7h16M4 17h16M8 4v6m8 4v6",
  plus: "M12 5v14M5 12h14",
  arrow: "m9 18 6-6-6-6",
  back: "m15 18-6-6 6-6",
  search: "m21 21-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  wallet: "M20 8V5H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v9H5a2 2 0 0 1-2-2V7m18 6h-5v3h5",
  down: "M12 3v17m-6-6 6 6 6-6",
  up: "M12 21V4M6 10l6-6 6 6",
  send: "m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2",
  logout: "M10 17l5-5-5-5m5 5H3m11-8h6v16h-6",
};

function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function Logo() {
  return <a className="brand" href="#dashboard"><span className="brand-icon"><Icon name="book" /></span>
    <span>Kirana<span className="brand-sub">UDHAAR LEDGER</span></span></a>;
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function Auth({ authenticate }) {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authenticate(mode, Object.fromEntries(new FormData(event.currentTarget)));
    } catch (failure) {
      setError(failure.status ? failure.message : "Could not connect. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="auth-layout">
    <section className="auth-hero">
      <Logo />
      <div className="hero-copy">
        <div className="hero-icon"><Icon name="book" size={38} /></div>
        <h1>Keep track<br />of every rupee.</h1>
        <p>Your shop’s credit, payments, and customer balances in one daily ledger.</p>
      </div>
    </section>
    <section className="auth-body">
      <div className="auth-card">
        <h2>{signup ? "Create your shop account" : "Sign in to your ledger"}</h2>
        <p className="muted">{signup ? "Set up your shop in a few seconds." : "Use your shop account to continue."}</p>
        <form className="form" onSubmit={submit}>
          {signup && <label>Shop name<input name="shop" maxLength={80} autoComplete="organization" required /></label>}
          <label>Email address<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
          <label>Password<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} maxLength={72} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"} <Icon name="arrow" size={16} /></button>
        </form>
        <p className="auth-switch">{signup ? "Already have an account?" : "New to Kirana?"} <button className="text-button" onClick={() => {
          setMode(signup ? "login" : "signup"); setError("");
        }} disabled={busy}>{signup ? "Sign in" : "Create an account"}</button></p>
      </div>
    </section>
  </main>;
}

function customerBalances(ledger) {
  const balances = new Map();
  let collected = 0;
  const month = shopDate().slice(0, 7);
  for (const entry of ledger.entries) {
    const sign = entry.type === "payment" ? -1 : 1;
    balances.set(entry.customerId, (balances.get(entry.customerId) || 0) + sign * entry.amountPaise);
    if (sign === -1 && entry.date.startsWith(month)) collected += entry.amountPaise;
  }
  return { balances, collected };
}

function CustomerRow({ customer, balance }) {
  return <a className="customer-row" href={`#customer/${customer.id}`}>
    <span className="avatar">{initials(customer.name)}</span>
    <span className="row-name"><strong>{customer.name}</strong><small>{customer.phone}</small></span>
    <strong className="row-amount">{money(Math.abs(balance))}{balance < 0 && <small> advance</small>}</strong>
    <Icon name="arrow" size={16} />
  </a>;
}

function Stat({ icon, label, value, detail }) {
  return <div className="stat"><span className="stat-icon"><Icon name={icon} /></span>
    <div className="stat-label">{label}</div><strong>{value}</strong><small>{detail}</small></div>;
}

function Empty({ icon = "book", children }) {
  return <div className="empty"><span className="stat-icon"><Icon name={icon} /></span><p>{children}</p></div>;
}

function Dashboard({ ledger, balances, collected, shop }) {
  const owing = ledger.customers.filter(({ id }) => balances.get(id) > 0)
    .sort((a, b) => balances.get(b.id) - balances.get(a.id));
  const pending = owing.reduce((total, { id }) => total + balances.get(id), 0);
  const month = new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "Asia/Kolkata" }).format(new Date());
  return <>
    <div className="page-heading"><div><h1>Dashboard</h1><p className="muted">Here’s what’s happening at {shop}.</p></div>
      <a className="primary" href="#new"><Icon name="plus" size={18} /> Add customer</a></div>
    <div className="stats">
      <Stat icon="wallet" label="Total pending" value={money(pending)} detail="Outstanding customer balances" />
      <Stat icon="down" label="This month’s collections" value={money(collected)} detail={month + " payments received"} />
      <Stat icon="users" label="Customers with dues" value={owing.length} detail={ledger.customers.length + " customers in your ledger"} />
    </div>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-heading"><div><h2>Top outstanding balances</h2><p className="muted">Customers with the most to clear</p></div><a href="#customers" className="text-button">View all <Icon name="arrow" size={15} /></a></div>
        {owing.length ? owing.slice(0, 5).map((customer) => <CustomerRow key={customer.id} customer={customer} balance={balances.get(customer.id)} />) :
          <Empty icon="users">No outstanding balances.</Empty>}</section>
      <section className="panel"><div className="panel-heading"><div><h2>Recent activity</h2><p className="muted">Latest dated transactions</p></div></div>
        {ledger.entries.length ? ledger.entries.slice(0, 5).map((entry) => <EntryRow key={entry.id} entry={entry}
          name={ledger.customers.find(({ id }) => id === entry.customerId)?.name} />) : <Empty>No transactions yet.</Empty>}</section>
    </div>
  </>;
}

function Customers({ ledger, balances }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const list = ledger.customers.filter(({ name, phone }) => name.toLowerCase().includes(query) || phone.includes(query));
  return <>
    <div className="page-heading"><div><h1>Customers</h1><p className="muted">Find a customer and open their ledger.</p></div>
      <a className="primary" href="#new"><Icon name="plus" size={18} /> Add customer</a></div>
    <section className="panel">
      <div className="panel-heading"><div><h2>Customer directory</h2><p className="muted">{ledger.customers.length} in your ledger</p></div>
        <label className="search"><Icon name="search" size={18} /><input aria-label="Search customers" placeholder="Search name or phone" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
      {list.length ? list.map((customer) => <CustomerRow key={customer.id} customer={customer} balance={balances.get(customer.id) || 0} />) :
        <Empty icon="users">{query ? "No customers match your search." : "Add your first customer to start recording credit."}</Empty>}
    </section>
  </>;
}

function AddCustomer({ save }) {
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = values.get("name").trim();
    const phone = values.get("phone").trim().replace(/^[+]91\s?/, "").replace(/[\s-]/g, "");
    if (!name || !/^\d{10}$/.test(phone)) return setError("Enter a name and a 10-digit phone number.");
    try {
      const id = newId();
      save("customer", { id, name, phone });
      location.hash = "customer/" + id;
    } catch {
      setError("Could not save on this device. Check that browser storage is available.");
    }
  }
  return <>
    <a className="back" href="#customers"><Icon name="back" size={15} /> Back to customers</a>
    <div className="page-heading"><div><h1>Add customer</h1><p className="muted">Create a ledger for a customer.</p></div></div>
    <section className="panel form-panel"><form className="form" onSubmit={submit}>
      <label>Customer name<input name="name" autoComplete="off" maxLength={100} required /></label>
      <label>Phone number<input name="phone" type="tel" autoComplete="off" maxLength={18} placeholder="10-digit mobile number" required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary"><Icon name="plus" size={18} /> Save customer</button>
    </form></section>
  </>;
}

function EntryRow({ entry, name }) {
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

function EntryForm({ customer, save }) {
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

function CustomerLedger({ customer, entries, balance, user, save }) {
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

function Settings({ user, update }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const upi = new FormData(event.currentTarget).get("upi");
    setBusy(true);
    try {
      await update(upi);
      setError(false);
      setMessage("Payment settings saved.");
    } catch (failure) {
      setError(true);
      setMessage(failure.status ? failure.message : "Connect to the internet to change payment settings.");
    } finally {
      setBusy(false);
    }
  }
  return <><div className="page-heading"><div><h1>Settings</h1><p className="muted">{user.shop} · {user.email}</p></div></div>
    <section className="panel form-panel"><h2>Payment details</h2><form className="form" onSubmit={submit}>
      <label>UPI ID<input name="upi" defaultValue={user.upi} placeholder="yourshop@bank" maxLength={141} autoComplete="off" /></label>
      <p className="muted">Payment reminders use this ID to make a UPI payment link.</p>
      {message && <p role={error ? "alert" : "status"} className={error ? "error" : "muted"}>{message}</p>}
      <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
    </form></section>
  </>;
}

const navigation = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard" },
  { key: "customers", label: "Customers", icon: "users" },
  { key: "settings", label: "Settings", icon: "settings" },
];

export default function LedgerApp() {
  const app = useLedger();
  const [route, setRoute] = useState("dashboard");
  const [error, setError] = useState("");
  useEffect(() => {
    const readRoute = () => setRoute(location.hash.slice(1) || "dashboard");
    readRoute();
    addEventListener("hashchange", readRoute);
    return () => removeEventListener("hashchange", readRoute);
  }, []);
  if (app.session === undefined) return <main className="loading"><Logo /><p role="status">Opening your ledger…</p></main>;
  if (!app.session) return <Auth authenticate={app.authenticate} />;
  const { user } = app.session;
  const { ledger, operations, status } = app;
  const { balances, collected } = customerBalances(ledger);
  const customerId = route.startsWith("customer/") ? route.slice(9) : "";
  const customer = ledger.customers.find(({ id }) => id === customerId);
  const active = customerId || route === "new" ? "customers" : route;
  const queued = operations.filter((op) => !op.error).length;
  const failed = operations.filter((op) => op.error);
  const syncText = { online: "Up to date", syncing: "Syncing…", offline: "Offline", retry: "Connection interrupted", connecting: "Connecting…" };
  async function logout() {
    try {
      await app.logout();
      location.hash = "dashboard";
      setError("");
    } catch (failure) {
      setError(failure.status ? failure.message : failure.message === "Sync or discard pending changes before signing out."
        ? failure.message : "Reconnect to sign out safely.");
    }
  }
  return <div className="app-layout">
    <aside className="sidebar"><Logo />
      <nav aria-label="Main navigation">{navigation.map(({ key, label, icon }) => <a key={key} href={`#${key}`}
        aria-current={active === key ? "page" : undefined}><Icon name={icon} />{label}</a>)}</nav>
      <div className="sidebar-footer"><span className="avatar">{initials(user.shop)}</span><span><strong>{user.shop}</strong><small>Shop account</small></span>
        <button onClick={logout} title="Sign out" aria-label="Sign out"><Icon name="logout" size={20} /></button></div>
    </aside>
    <main className="workspace">
      <header className="topbar"><span>{user.shop}</span><button className="sync" onClick={() => void app.synchronize()} title="Sync ledger" aria-label="Sync ledger">
        <span className={`status-dot ${status}`} /> {syncText[status]}{queued ? ` · ${queued} pending` : ""}</button></header>
      <div className="content">
        {error && <p role="alert" className="notice error">{error}</p>}
        {failed.map((op) => <div role="alert" className="notice error" key={op.record.id}>
          <span>{op.kind === "customer" ? op.record.name : money(op.record.amountPaise)}: {op.error}</span>
          <button className="text-button" onClick={() => app.discard(op.record.id)}>Discard</button></div>)}
        {route === "customers" ? <Customers ledger={ledger} balances={balances} /> :
          route === "new" ? <AddCustomer save={app.save} /> :
          route === "settings" ? <Settings key={user.id} user={user} update={app.updateUpi} /> :
          customerId ? <CustomerLedger key={customerId} customer={customer} user={user}
            entries={ledger.entries.filter((entry) => entry.customerId === customerId)} balance={balances.get(customerId) || 0} save={app.save} /> :
          <Dashboard ledger={ledger} balances={balances} collected={collected} shop={user.shop} />}
      </div>
    </main>
  </div>;
}
