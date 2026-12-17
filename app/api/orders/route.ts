import { NextRequest, NextResponse } from "next/server";
import { createOrder } from "@restura/services/order.service";
import { memberEmailFor } from "@restura/services/club.service";
import { logError } from "@restura/lib/utils/error-handler";
import { OrderInputError } from "@restura/lib/orders/price";
import prismadb from "@restura/lib/prismadb";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessId,
      orderType,
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      deliveryInstructions,
      items,
      tableId,
      code,
    } = body;

    if (
      !businessId ||
      !orderType ||
      !customerName ||
      !customerEmail ||
      !customerPhone ||
      !items ||
      !Array.isArray(items)
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (!["DINE_IN", "TAKEAWAY", "DELIVERY"].includes(orderType)) {
      return NextResponse.json({ error: "Invalid order type" }, { status: 400 });
    }

    if (orderType === "DELIVERY" && !deliveryAddress) {
      return NextResponse.json(
        { error: "Delivery address is required for delivery orders" },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Order must contain at least one item" },
        { status: 400 }
      );
    }

    const { order, checkoutUrl } = await createOrder({
      businessId,
      orderType,
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      deliveryInstructions,
      items,
      tableId: typeof tableId === "string" ? tableId : null,
      code: typeof code === "string" ? code.slice(0, 40) : null,
      memberEmail: typeof businessId === "string" ? await memberEmailFor(businessId) : null,
      payAtCounter: body.payAtCounter === true,
      origin: request.nextUrl.origin,
    });

    // The guest assistant helped fill this basket: mark its chat "Led to an order" (never fails the order).
    if (typeof body.chatId === "string" && /^[0-9a-f-]{36}$/i.test(body.chatId)) {
      await prismadb.aiChat
        .updateMany({ where: { id: body.chatId, businessId, orderedAt: null }, data: { orderedAt: new Date() } })
        .catch(() => {});
    }

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        discount: order.discount,
        discountLabel: order.discountLabel,
        status: order.status,
      },
      // Set when the guest pays now: open Stripe's payment page.
      checkoutUrl,
    });
  } catch (error) {
    if (error instanceof OrderInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    logError(error, "Order creation error");
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
