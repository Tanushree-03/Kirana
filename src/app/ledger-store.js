export const SESSION_KEY = "kirana:session";
const empty = { customers: [], entries: [] };

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function cachedSession() {
  const session = read(SESSION_KEY, null);
  return session?.expiresAt > Date.now() ? session : null;
}

export function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

const snapshotKey = (owner) => `kirana:${owner}:snapshot`;
const queuePrefix = (owner) => `kirana:${owner}:queue:`;

export function saveSnapshot(owner, snapshot) {
  localStorage.setItem(snapshotKey(owner), JSON.stringify(snapshot));
}

export function pending(owner) {
  const prefix = queuePrefix(owner);
  return Object.keys(localStorage).filter((key) => key.startsWith(prefix))
    .map((key) => read(key, null)).filter(Boolean)
    .sort((a, b) => Number(a.kind === "entry") - Number(b.kind === "entry") || a.createdAt - b.createdAt);
}

export function queue(owner, operation) {
  localStorage.setItem(queuePrefix(owner) + operation.record.id, JSON.stringify(operation));
}

export function removePending(owner, id) {
  localStorage.removeItem(queuePrefix(owner) + id);
}

export function clearShop(owner) {
  localStorage.removeItem(snapshotKey(owner));
}

export function localLedger(owner) {
  const snapshot = read(snapshotKey(owner), empty);
  const customers = new Map(snapshot.customers.map((record) => [record.id, record]));
  const entries = new Map(snapshot.entries.map((record) => [record.id, record]));
  for (const op of pending(owner)) {
    if (!op.error) (op.kind === "customer" ? customers : entries).set(op.record.id, op.record);
  }
  return {
    customers: [...customers.values()].sort((a, b) => a.name.localeCompare(b.name)),
    entries: [...entries.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
  };
}

export function newId() {
  const seconds = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
  return seconds + [...crypto.getRandomValues(new Uint8Array(8))]
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function request(path, { method = "GET", body, owner } = {}) {
  const response = await fetch("/api" + path, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    headers: { ...(owner && { "X-Kirana-Shop": owner }),
      ...(method !== "GET" && { "Content-Type": "application/json" }) },
    ...(method !== "GET" && { body: JSON.stringify(body ?? {}) }),
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.message || "Request failed."), { status: response.status });
  return data;
}

export const shopDate = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const money = (paise) => rupees.format(paise / 100);
