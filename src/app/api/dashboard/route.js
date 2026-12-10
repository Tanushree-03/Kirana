import { shopRoute } from "@/app/api/_lib/session";
import { publicCustomer } from "@/app/api/_lib/records";
import { json } from "@/app/api/_lib/http";

export const GET = shopRoute(async ({ customers, entries, ownerId }) => {
  const month = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date()).slice(0, 7);
  const [people, totals] = await Promise.all([
    customers.find({ ownerId }).toArray(),
    entries.aggregate([
      { $match: { ownerId } },
      { $group: {
        _id: "$customerId",
        balancePaise: { $sum: { $cond: [
          { $eq: ["$type", "credit"] }, "$amountPaise", { $multiply: ["$amountPaise", -1] },
        ] } },
        collectedPaise: { $sum: { $cond: [
          { $and: [{ $eq: ["$type", "payment"] }, { $eq: [{ $substrBytes: ["$date", 0, 7] }, month] }] },
          "$amountPaise", 0,
        ] } },
      } },
    ]).toArray(),
  ]);
  const byId = new Map(totals.map((total) => [String(total._id), total]));
  const owing = people.map((record) => ({
    ...publicCustomer(record), balancePaise: byId.get(String(record._id))?.balancePaise || 0,
  })).filter(({ balancePaise }) => balancePaise > 0)
    .sort((a, b) => b.balancePaise - a.balancePaise || a.name.localeCompare(b.name));
  return json({
    pendingPaise: owing.reduce((sum, customer) => sum + customer.balancePaise, 0),
    collectedPaise: totals.reduce((sum, total) => sum + total.collectedPaise, 0),
    customerCount: people.length, owingCount: owing.length, topCustomers: owing.slice(0, 5),
  });
});
