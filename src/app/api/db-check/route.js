import { database } from "@/app/api/_lib/database";
import { json } from "@/app/api/_lib/http";

export async function GET() {
  try {
    const { db } = await database();
    await db.command({ ping: 1 });
    return json({ database: "connected" });
  } catch {
    return json({ database: "unavailable" }, 503);
  }
}
