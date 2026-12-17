import { NextRequest, NextResponse } from "next/server";
import { quoteOrder } from "@restura/services/deal.service";
import { memberEmailFor } from "@restura/services/club.service";
import { OrderInputError } from "@restura/lib/orders/price";
import { logError } from "@restura/lib/utils/error-handler";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Public: what checkout shows before ordering (discount, nudges, code message). Saves nothing. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const { businessId, orderType, items, code, email, phone } = body ?? {};
    if (typeof businessId !== "string" || !["DINE_IN", "TAKEAWAY", "DELIVERY"].includes(orderType) || !Array.isArray(items) || items.length > 100) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (!items.length) return NextResponse.json({ subtotal: 0, deliveryCharge: 0, discount: 0, total: 0, label: null, codeStatus: "none", codeMessage: null, nudges: [] });
    const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);
    const memberEmail = await memberEmailFor(businessId);
    const q = await quoteOrder(businessId, { orderType, items, code: str(code, 40), email: str(email, 200), phone: str(phone, 40), memberEmail });
    // Internal ids stay on the server.
    const { dealId: _d, rewardCodeId: _r, ...pub } = q;
    void _d;
    void _r;
    return NextResponse.json(pub);
  } catch (error) {
    if (error instanceof OrderInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    logError(error, "Deal quote error");
    return NextResponse.json({ error: "Couldn't check the price" }, { status: 500 });
  }
}
