import { useState } from "react";

export function Settings({ user, update }) {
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
