import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import prismadb from "@restura/lib/prismadb";
import { logError } from "@restura/lib/utils/error-handler";

// Force dynamic rendering for this API route
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { statusId: string } }
) {
  try {
    // Optional auth check - allow public access but log if user is authenticated
    const { userId } = auth();

    // Continue with the request even if no user is authenticated
    // This allows the route to work for both authenticated and public access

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
    logError(error, "TABLE_STATUS_PATCH");
    return new NextResponse("Internal Error", { status: 500 });
  }
}
