import { useState } from "react";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

export function Auth({ authenticate }) {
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
