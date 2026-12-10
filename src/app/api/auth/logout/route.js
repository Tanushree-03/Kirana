import { endSession, shopRoute } from "@/app/api/_lib/session";

export const POST = shopRoute(endSession, { write: true });
