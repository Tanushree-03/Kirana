import { shopDate } from "./format";

export function customerBalances(ledger) {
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
