import { Icon } from "./Icon";
import { CustomerRow, Empty, EntryRow, Stat } from "./LedgerUI";
import { money } from "../_lib/format";

export function Dashboard({ ledger, balances, collected, shop }) {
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
