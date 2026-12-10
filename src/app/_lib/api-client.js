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
