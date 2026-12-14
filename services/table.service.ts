import prismadb from "@restura/lib/prismadb";

export interface CreateTableData {
  businessId: string;
  name: string;
  capacity: number;
}

export interface UpsertTableStatusData {
  tableId: string;
  businessId: string;
  status: string;
  customerName?: string;
  numberOfGuests?: number;
  startTime?: string;
  endTime?: string;
  notes?: string;
}

export interface UpdateTableStatusData {
  status: string;
  customerName?: string;
  numberOfGuests?: number;
  startTime?: string;
  endTime?: string;
  notes?: string;
}

export async function createTable(data: CreateTableData) {
  const existingTables = await prismadb.table.findMany({
    where: { businessId: data.businessId },
    orderBy: { id: "asc" },
  });

  const tableIndex = existingTables.length;
  const gridSize = 4;
  const row = Math.floor(tableIndex / gridSize);
  const col = tableIndex % gridSize;
  const positionX = 10 + col * 20;
  const positionY = 10 + row * 20;

  return prismadb.table.create({
    data: {
      name: data.name,
      capacity: data.capacity,
      positionX,
      positionY,
      businessId: data.businessId,
    },
  });
}

export async function getTablesByBusiness(businessId: string) {
  return prismadb.table.findMany({
    where: { businessId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export async function getTablesWithStatus(businessId: string) {
  return prismadb.table.findMany({
    where: { businessId, isActive: true },
    include: { status: true },
  });
}

export async function upsertTableStatus(data: UpsertTableStatusData) {
  const table = await prismadb.table.findFirst({
    where: { id: data.tableId, businessId: data.businessId },
  });

  if (!table) return null;

  return prismadb.tableStatus.upsert({
    where: { tableId: data.tableId },
    update: {
      status: data.status,
      customerName: data.customerName ?? "",
      numberOfGuests: data.numberOfGuests ?? 0,
      startTime: data.startTime ?? "",
      endTime: data.endTime ?? "",
      notes: data.notes ?? "",
      updatedAt: new Date(),
    },
    create: {
      tableId: data.tableId,
      status: data.status,
      customerName: data.customerName ?? "",
      numberOfGuests: data.numberOfGuests ?? 0,
      startTime: data.startTime ?? "",
      endTime: data.endTime ?? "",
      notes: data.notes ?? "",
    },
  });
}

export async function updateTableStatus(
  id: string,
  data: UpdateTableStatusData
) {
  return prismadb.tableStatus.update({
    where: { id },
    data: {
      status: data.status,
      customerName: data.customerName ?? "",
      numberOfGuests: data.numberOfGuests ?? 0,
      startTime: data.startTime ?? "",
      endTime: data.endTime ?? "",
      notes: data.notes ?? "",
      updatedAt: new Date(),
    },
  });
}
