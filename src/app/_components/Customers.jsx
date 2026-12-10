import { useState } from "react";
import { Icon } from "./Icon";
import { CustomerRow, Empty } from "./LedgerUI";
import { newId } from "../_lib/browser-store";

export function Customers({ ledger, balances }) {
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

export function AddCustomer({ save }) {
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
