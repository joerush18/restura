import type { Prisma, PrismaClient } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { COST } from "@restura/lib/ai/allowance";
import { costMicros } from "@restura/lib/ai/cost";

type Db = Prisma.TransactionClient | PrismaClient;

export async function logAiUsage(db: Db, row: { businessId: string; feature: string; model: string; inputTokens: number; outputTokens: number }) {
  await db.aiUsage.create({ data: { ...row, costMicros: costMicros(row.model, row.inputTokens, row.outputTokens) } });
}

/** This month's allowance used (saved Pro imports × their cost) and whether the free import is gone. */
export async function aiStanding(businessId: string, now: Date, db: Db = prismadb): Promise<{ usedThisMonth: number; freeImportUsed: boolean }> {
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [imports, free] = await Promise.all([
    db.aiUsage.count({ where: { businessId, feature: "menu-import", createdAt: { gte: monthStart } } }),
    db.aiUsage.count({ where: { businessId, feature: "menu-import-free" } }),
  ]);
  return { usedThisMonth: imports * COST["menu-import"], freeImportUsed: free > 0 };
}

/** Guest assistant this month (UTC): messages guests sent, chats, and chats that led to an order. */
export async function chatsThisMonth(businessId: string, now: Date, db: Db = prismadb) {
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [messages, chats, ordered] = await Promise.all([
    db.aiChatMessage.count({ where: { role: "guest", createdAt: { gte: since }, chat: { businessId } } }),
    db.aiChat.count({ where: { businessId, startedAt: { gte: since }, messageCount: { gt: 0 } } }),
    db.aiChat.count({ where: { businessId, startedAt: { gte: since }, orderedAt: { not: null } } }),
  ]);
  return { messages, chats, ordered };
}
