import { shopRoute } from "@/app/api/_lib/session";
import { trim } from "@/app/api/_lib/records";
import { invalid, json } from "@/app/api/_lib/http";

export const PATCH = shopRoute(async ({ body, users, ownerId, session }) => {
  const upi = trim(body.upi);
  if (upi && !/^[a-z0-9._-]{2,100}@[a-z0-9.-]{2,40}$/i.test(upi)) {
    return invalid("Enter a UPI ID such as shop@bank.");
  }
  await users.updateOne({ _id: ownerId }, { $set: { upi } });
  return json({ ...session, user: { ...session.user, upi } });
}, { write: true });
