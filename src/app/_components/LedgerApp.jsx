"use client";

import { useEffect, useState } from "react";
import { Auth } from "./Auth";
import { Dashboard } from "./Dashboard";
import { AddCustomer, Customers } from "./Customers";
import { CustomerLedger } from "./CustomerLedger";
import { Settings } from "./Settings";
import { LedgerShell } from "./LedgerShell";
import { Logo } from "./Logo";
import { useLedger } from "../_lib/use-ledger";
import { customerBalances } from "../_lib/summary";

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
  if (app.session === undefined) {
    return (
      <main className="loading">
        <Logo />
        <p role="status">Opening your ledger…</p>
      </main>
    );
  }
  if (!app.session) return <Auth authenticate={app.authenticate} />;
  const { user } = app.session;
  const { ledger, operations, status } = app;
  const { balances, collected } = customerBalances(ledger);
  const customerId = route.startsWith("customer/") ? route.slice(9) : "";
  const customer = ledger.customers.find(({ id }) => id === customerId);
  const active = customerId || route === "new" ? "customers" : route;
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
  let screen;
  if (customerId) {
    screen = (
      <CustomerLedger
        key={customerId}
        customer={customer}
        user={user}
        entries={ledger.entries.filter((entry) => entry.customerId === customerId)}
        balance={balances.get(customerId) || 0}
        save={app.save}
      />
    );
  } else if (route === "customers") {
    screen = <Customers ledger={ledger} balances={balances} />;
  } else if (route === "new") {
    screen = <AddCustomer save={app.save} />;
  } else if (route === "settings") {
    screen = <Settings key={user.id} user={user} update={app.updateUpi} />;
  } else {
    screen = <Dashboard ledger={ledger} balances={balances} collected={collected} shop={user.shop} />;
  }

  return (
    <LedgerShell
      user={user}
      active={active}
      operations={operations}
      status={status}
      synchronize={app.synchronize}
      discard={app.discard}
      logout={logout}
      error={error}
    >
      {screen}
    </LedgerShell>
  );
}
