"use server";

import prismadb from "@restura/lib/prismadb";
import { allowed, assertCan } from "@restura/lib/auth/access";
import { can } from "@restura/lib/plans/features";

/** Settings → Guest assistant. Switching on needs Pro; switching off always works. */
export async function setAiChat(businessId: string, on: boolean): Promise<{ ok: boolean; message?: string }> {
  if (!(await allowed(businessId, "settings.manage"))) return { ok: false, message: "Not allowed" };
  if (on) {
    const b = await prismadb.business.findUnique({ where: { id: businessId }, select: { plan: true, planUntil: true } });
    if (!b || !can(b, "aiChat", new Date())) return { ok: false, message: "The guest assistant is a Pro feature." };
  }
  await prismadb.business.update({ where: { id: businessId }, data: { aiChatOn: on === true } });
  return { ok: true };
}

export type ChatSummary = { id: string; startedAt: string; lastAt: string; messages: number; table: string | null; ordered: boolean; preview: string };

/** Guest chats, newest first, 30 at a time. */
export async function listChats(businessId: string, before?: string): Promise<ChatSummary[]> {
  await assertCan(businessId, "customers.view");
  const rows = await prismadb.aiChat.findMany({
    where: { businessId, messageCount: { gt: 0 }, ...(before ? { lastAt: { lt: new Date(before) } } : {}) },
    orderBy: { lastAt: "desc" },
    take: 30,
    select: { id: true, startedAt: true, lastAt: true, messageCount: true, tableId: true, orderedAt: true, messages: { where: { role: "guest" }, orderBy: { createdAt: "asc" }, take: 1, select: { text: true } } },
  });
  const tables = await prismadb.table.findMany({ where: { businessId, id: { in: rows.map((r) => r.tableId).filter((t): t is string => !!t) } }, select: { id: true, name: true } });
  return rows.map((r) => ({
    id: r.id,
    startedAt: r.startedAt.toISOString(),
    lastAt: r.lastAt.toISOString(),
    messages: r.messageCount,
    table: tables.find((t) => t.id === r.tableId)?.name ?? null,
    ordered: !!r.orderedAt,
    preview: r.messages[0]?.text.slice(0, 120) ?? "",
  }));
}

/** One chat's messages, for the owner to read. */
export async function readChat(businessId: string, chatId: string): Promise<{ role: string; text: string; at: string }[]> {
  await assertCan(businessId, "customers.view");
  const chat = await prismadb.aiChat.findFirst({ where: { id: chatId, businessId }, select: { id: true } });
  if (!chat) return [];
  const rows = await prismadb.aiChatMessage.findMany({ where: { chatId }, orderBy: { createdAt: "asc" }, take: 200, select: { role: true, text: true, createdAt: true } });
  return rows.map((r) => ({ role: r.role, text: r.text, at: r.createdAt.toISOString() }));
}
