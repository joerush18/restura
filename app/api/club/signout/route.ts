import { signOut } from "@restura/services/club.service";
import { handle } from "../handle";

export const dynamic = "force-dynamic";

export const POST = (req: Request) => handle(async (b) => void (typeof b.businessId === "string" && signOut(b.businessId)), req);
