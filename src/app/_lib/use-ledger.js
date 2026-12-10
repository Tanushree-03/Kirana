import { useCallback, useEffect, useRef, useState } from "react";
import {
  SESSION_KEY, cachedSession, clearShop, localLedger, pending, queue, removePending,
  saveSession, saveSnapshot,
} from "./browser-store";
import { request } from "./api-client";

export function useLedger() {
  const [session, setSession] = useState(undefined);
  const [ledger, setLedger] = useState({ customers: [], entries: [] });
  const [operations, setOperations] = useState([]);
  const [status, setStatus] = useState("connecting");
  const active = useRef(null);
  const syncing = useRef(false);
  const signedOut = useRef(false);

  const refreshLocal = useCallback((owner) => {
    setLedger(localLedger(owner));
    setOperations(pending(owner));
  }, []);

  const applySession = useCallback((value) => {
    active.current = value;
    saveSession(value);
    setSession(value);
    if (value) refreshLocal(value.user.id);
    else {
      setLedger({ customers: [], entries: [] });
      setOperations([]);
    }
  }, [refreshLocal]);

  const synchronize = useCallback(async (candidate = active.current) => {
    if (!candidate || signedOut.current || syncing.current || !navigator.onLine) return;
    const owner = candidate.user.id;
    const stillActive = () => active.current?.user.id === owner && !signedOut.current;
    syncing.current = true;
    setStatus((previous) => previous === "online" && !pending(owner).length ? previous : "syncing");

    async function syncShop() {
      if (!stillActive()) return;
      const current = await request("/auth/session");
      if (!stillActive()) return;
      if (current.user.id !== owner) {
        applySession(current);
        return;
      }
      for (const op of pending(owner)) {
        if (!stillActive()) return;
        if (op.error || op.accepted) continue;
        const path = op.kind === "customer" ? "/customers" : `/customers/${op.record.customerId}/entries`;
        try {
          await request(path, { method: "POST", body: op.record, owner });
          queue(owner, { ...op, accepted: true });
        } catch (error) {
          if (![400, 404, 409].includes(error.status)) throw error;
          queue(owner, { ...op, error: error.message });
        }
      }
      const snapshot = await request("/ledger", { owner });
      if (!stillActive()) return;
      saveSnapshot(owner, snapshot);
      const saved = new Set([...snapshot.customers, ...snapshot.entries].map(({ id }) => id));
      for (const op of pending(owner)) {
        if (op.accepted && saved.has(op.record.id)) removePending(owner, op.record.id);
      }
      applySession(current);
      setStatus("online");
    }

    try {
      if (navigator.locks) await navigator.locks.request("kirana-sync:" + owner, syncShop);
      else await syncShop();
    } catch (error) {
      if (!stillActive()) return;
      if ([401, 412].includes(error.status) || candidate.expiresAt <= Date.now()) applySession(null);
      else {
        refreshLocal(owner);
        setStatus(navigator.onLine ? "retry" : "offline");
      }
    } finally {
      syncing.current = false;
    }
  }, [applySession, refreshLocal]);

  useEffect(() => {
    let mounted = true;
    async function restore() {
      try {
        const current = await request("/auth/session");
        if (!mounted) return;
        applySession(current);
        void synchronize(current);
      } catch (error) {
        if (!mounted) return;
        const cached = error.status === 401 ? null : cachedSession();
        applySession(cached);
        setStatus(navigator.onLine ? "retry" : "offline");
      }
    }
    void restore();
    const online = () => void synchronize();
    const offline = () => setStatus("offline");
    const storage = (event) => {
      if (event.key === SESSION_KEY) {
        active.current = cachedSession();
        signedOut.current = !active.current;
        setSession(active.current);
        if (!active.current) {
          setLedger({ customers: [], entries: [] });
          setOperations([]);
        }
      }
      if (active.current && event.key?.startsWith(`kirana:${active.current.user.id}:`)) {
        refreshLocal(active.current.user.id);
      }
      if (event.key === SESSION_KEY && active.current) refreshLocal(active.current.user.id);
    };
    const timer = setInterval(() => {
      if (active.current && active.current.expiresAt <= Date.now()) applySession(null);
      else online();
    }, 8_000);
    addEventListener("online", online);
    addEventListener("offline", offline);
    addEventListener("storage", storage);
    return () => {
      mounted = false;
      clearInterval(timer);
      removeEventListener("online", online);
      removeEventListener("offline", offline);
      removeEventListener("storage", storage);
    };
  }, [applySession, refreshLocal, synchronize]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((registration) => {
      const urls = performance.getEntriesByType("resource").map(({ name }) => name);
      registration.active?.postMessage({ type: "CACHE_SHELL", urls });
    }).catch(() => {});
  }, []);

  async function authenticate(mode, body) {
    const value = await request("/auth/" + mode, { method: "POST", body });
    signedOut.current = false;
    applySession(value);
    await synchronize(value);
  }

  async function logout() {
    const owner = active.current.user.id;
    if (pending(owner).length) throw new Error("Sync or discard pending changes before signing out.");
    signedOut.current = true;
    try {
      await request("/auth/logout", { method: "POST", owner });
      clearShop(owner);
      applySession(null);
    } catch (error) {
      signedOut.current = false;
      throw error;
    }
  }

  function save(kind, record) {
    const owner = active.current.user.id;
    queue(owner, { kind, record, createdAt: Date.now() });
    refreshLocal(owner);
    if (navigator.onLine) setTimeout(() => void synchronize(), 0);
    else setStatus("offline");
  }

  function discard(id) {
    const owner = active.current.user.id;
    removePending(owner, id);
    refreshLocal(owner);
  }

  async function updateUpi(upi) {
    const value = await request("/settings", { method: "PATCH", body: { upi }, owner: active.current.user.id });
    applySession(value);
  }

  return { session, ledger, operations, status, synchronize, authenticate, logout, save, discard, updateUpi };
}
