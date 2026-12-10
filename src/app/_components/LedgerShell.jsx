import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { initials, money } from "../_lib/format";

const navigation = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard" },
  { key: "customers", label: "Customers", icon: "users" },
  { key: "settings", label: "Settings", icon: "settings" },
];

const syncText = { online: "Up to date", syncing: "Syncing…", offline: "Offline", retry: "Connection interrupted", connecting: "Connecting…" };

export function LedgerShell({ user, active, operations, status, synchronize, discard, logout, error, children }) {
  const failed = operations.filter((op) => op.error);
  const queued = operations.length - failed.length;
  return <div className="app-layout">
    <aside className="sidebar"><Logo />
      <nav aria-label="Main navigation">{navigation.map(({ key, label, icon }) => <a key={key} href={`#${key}`}
        aria-current={active === key ? "page" : undefined}><Icon name={icon} />{label}</a>)}</nav>
      <div className="sidebar-footer"><span className="avatar">{initials(user.shop)}</span><span><strong>{user.shop}</strong><small>Shop account</small></span>
        <button onClick={logout} title="Sign out" aria-label="Sign out"><Icon name="logout" size={20} /></button></div>
    </aside>
    <main className="workspace">
      <header className="topbar"><span>{user.shop}</span><button className="sync" onClick={() => void synchronize()} title="Sync ledger" aria-label="Sync ledger">
        <span className={`status-dot ${status}`} /> {syncText[status]}{queued ? ` · ${queued} pending` : ""}</button></header>
      <div className="content">
        {error && <p role="alert" className="notice error">{error}</p>}
        {failed.map((op) => <div role="alert" className="notice error" key={op.record.id}>
          <span>{op.kind === "customer" ? op.record.name : money(op.record.amountPaise)}: {op.error}</span>
          <button className="text-button" onClick={() => discard(op.record.id)}>Discard</button></div>)}
        {children}
      </div>
    </main>
  </div>;
}
