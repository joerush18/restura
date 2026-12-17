import { verifyCode } from "@restura/services/club.service";
import { handle } from "../handle";

export const dynamic = "force-dynamic";

/** Public: check the code and sign in (sets the club cookie). */
export const POST = (req: Request) =>
  handle(async (b) => {
    const m = await verifyCode(b.businessId as string, b.email, b.code);
    return { ok: true, name: m.name };
  }, req);
