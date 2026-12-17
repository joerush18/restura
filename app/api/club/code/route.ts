import { requestCode } from "@restura/services/club.service";
import { handle } from "../handle";

export const dynamic = "force-dynamic";

/** Public: email a 6-digit sign-in code. Joining and signing in are the same. */
export const POST = (req: Request) => handle(async (b) => void (await requestCode(b.businessId as string, b.email)), req);
