import { json } from "@/app/api/_lib/http";

export function GET() {
  return json({ status: "ok" });
}
