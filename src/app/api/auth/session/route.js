import { shopRoute } from "@/app/api/_lib/session";
import { json } from "@/app/api/_lib/http";

export const GET = shopRoute(({ session }) => json(session));
