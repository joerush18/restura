import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { statusId: string } }
) {
  try {
    const { userId } = auth();
    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { status, customerName, numberOfGuests, startTime, endTime, notes } =
      body;

    if (!status) {
      return new NextResponse("Status is required", { status: 400 });
    }

    // Update the table status
    const updatedStatus = await prismadb.tableStatus.update({
      where: {
        id: params.statusId,
      },
      data: {
        status: status,
        customerName: customerName || "",
        numberOfGuests: numberOfGuests || 0,
        startTime: startTime || "",
        endTime: endTime || "",
        notes: notes || "",
        updatedAt: new Date(),
      },
    });

    return NextResponse.json(updatedStatus);
  } catch (error) {
    console.error("[TABLE_STATUS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
