import { NextRequest, NextResponse } from "next/server";
import { createOrder } from "@restura/services/order.service";
import { logError } from "@restura/lib/utils/error-handler";
import { OrderInputError } from "@restura/lib/orders/price";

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

    const order = await createOrder({
      businessId,
      orderType,
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      deliveryInstructions,
      items,
      tableId: typeof tableId === "string" ? tableId : null,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status,
      },
    });
  } catch (error) {
    if (error instanceof OrderInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    logError(error, "Order creation error");
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
