import { NextResponse } from "next/server";
import { createHash } from "crypto";
import type { Prisma } from "@prisma/client";
import prismadb from "@restura/lib/prismadb";
import { planOf } from "@restura/lib/plans/features";
import { toWeek } from "@restura/lib/hours/week";
import { parseGroups } from "@restura/lib/menu/options";
import { aiEnabled, chatReply, type ChatTool } from "@restura/lib/ai/provider";
import { logAiUsage } from "@restura/lib/ai/usage";
import { chatInstructions } from "@restura/lib/ai/chat/instructions";
import { basketLines, bookingCard, chatLimit, dishCards, menuForPrompt, type Card, type ChatDish } from "@restura/lib/ai/chat/rules";

// Public (guests). Two short model calls at most; the AI call itself is cut off at 20s.
export const maxDuration = 30;

const UNAVAILABLE = "The assistant isn't available right now. You can still order from the menu.";
const BUSY = "That's a lot of messages. Please try again in a little while.";
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const monthStart = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

/** The guest's saved chat, for the panel after a reload. Only readable with its id, for its own restaurant. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const chatId = url.searchParams.get("chatId");
  if (!isId(businessId) || !isId(chatId)) return fail(404, "Not found");
  const chat = await prismadb.aiChat.findFirst({ where: { id: chatId, businessId }, select: { id: true } });
  if (!chat) return fail(404, "Not found");
  const rows = await prismadb.aiChatMessage.findMany({ where: { chatId }, orderBy: { createdAt: "desc" }, take: 50, select: { role: true, text: true, cards: true } });
  return NextResponse.json({ messages: rows.reverse() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const businessId = body?.businessId;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!isId(businessId)) return fail(404, "Not found");
  if (!message || message.length > 500) return fail(400, "Please keep your message under 500 characters.");
  if (!aiEnabled()) return fail(404, UNAVAILABLE);

  const now = new Date();
  const business = await prismadb.business.findUnique({
    where: { id: businessId },
    select: { name: true, plan: true, planUntil: true, aiChatOn: true, address: true, phone: true, timeZone: true, availabilities: { select: { id: true, day: true, start: true, end: true, isActive: true } } },
  });
  if (!business) return fail(404, "Not found");

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = createHash("sha256").update(`${ip}|${process.env.CLERK_SECRET_KEY ?? ""}`).digest("hex");
  const hourAgo = new Date(now.getTime() - 3_600_000);
  const existing = isId(body?.chatId) ? await prismadb.aiChat.findFirst({ where: { id: body.chatId, businessId }, select: { id: true } }) : null;

  const [usedThisMonth, chatLastHour, ipLastHour] = await Promise.all([
    prismadb.aiChatMessage.count({ where: { role: "guest", createdAt: { gte: monthStart(now) }, chat: { businessId } } }),
    existing ? prismadb.aiChatMessage.count({ where: { chatId: existing.id, role: "guest", createdAt: { gte: hourAgo } } }) : 0,
    prismadb.aiChatMessage.count({ where: { role: "guest", createdAt: { gte: hourAgo }, chat: { ipHash } } }),
  ]);
  const limit = chatLimit({ tier: planOf(business, now), on: business.aiChatOn, usedThisMonth, chatLastHour, ipLastHour });
  if (!limit.ok) return limit.reason === "busy" ? fail(429, BUSY) : fail(404, UNAVAILABLE);

  let chatId = existing?.id;
  if (!chatId) {
    const table = isId(body?.tableId) ? await prismadb.table.findFirst({ where: { id: body.tableId, businessId }, select: { id: true } }) : null;
    chatId = (await prismadb.aiChat.create({ data: { businessId, ipHash, tableId: table?.id ?? null }, select: { id: true } })).id;
  }

  const [history, menus] = await Promise.all([
    prismadb.aiChatMessage.findMany({ where: { chatId }, orderBy: { createdAt: "desc" }, take: 20, select: { role: true, text: true } }),
    prismadb.menu.findMany({ where: { businessId }, select: { id: true, title: true, description: true, price: true, image: true, isAvailable: true, options: true, categories: { select: { title: true }, take: 1 } }, orderBy: { title: "asc" } }),
  ]);
  const dishes: ChatDish[] = menus.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description ?? "",
    price: Number(m.price) || 0,
    image: m.image,
    section: m.categories[0]?.title ?? "Menu",
    available: m.isAvailable,
    groups: parseGroups(m.options),
  }));

  const tz = business.timeZone || "UTC";
  const today = `${now.toLocaleDateString("en-CA", { timeZone: tz })} (${now.toLocaleDateString("en-US", { weekday: "long", timeZone: tz })})`;
  const cards: Card[] = [];
  const runTool = (name: ChatTool, args: unknown): string => {
    const a = (args ?? {}) as Record<string, unknown>;
    if (name === "show_dishes") {
      const c = dishCards(a.dish_ids, dishes);
      if (c) cards.push(c);
      return c ? "Shown." : "None of those dishes are on the menu.";
    }
    if (name === "add_to_basket") {
      const got = basketLines(a.lines, dishes);
      cards.push(...got);
      const added = got.find((c) => c.kind === "added");
      const picks = got.filter((c) => c.kind === "pick").length;
      return [added?.kind === "added" ? `Added: ${added.lines.map((l) => `${l.quantity} × ${l.name}${l.label ? ` (${l.label})` : ""}`).join(", ")}.` : "", picks ? `${picks} dish(es) need the guest to pick options in the card shown.` : "", !got.length ? "Nothing added: those dishes aren't available." : ""].filter(Boolean).join(" ");
    }
    const c = bookingCard(a.date, a.party_size, now.toLocaleDateString("en-CA", { timeZone: tz }));
    if (c) cards.push(c);
    return c ? "Booking button shown; the guest books on the booking page." : "Couldn't offer that date; ask for a date in the next 90 days and the party size.";
  };

  const reply = await chatReply(
    {
      instructions: chatInstructions({ name: business.name ?? "this restaurant", menu: menuForPrompt(dishes), hours: toWeek(business.availabilities), address: business.address, phone: business.phone, today }),
      history: history.reverse().map((h) => ({ role: h.role === "guest" ? ("guest" as const) : ("bot" as const), text: h.text })),
      message,
      runTool,
    },
    AbortSignal.timeout(20_000)
  );
  if (reply.usage) await logAiUsage(prismadb, { businessId, feature: "guest-chat", ...reply.usage }).catch(() => {});

  const text = reply.ok ? reply.text || (cards.length ? "Here you go." : "Sorry, could you say that another way?") : null;
  await prismadb.$transaction([
    // Explicit times: saved together, the guest's message must still sort before the reply.
    prismadb.aiChatMessage.create({ data: { chatId, role: "guest", text: message, createdAt: now } }),
    ...(text ? [prismadb.aiChatMessage.create({ data: { chatId, role: "bot", text, createdAt: new Date(Math.max(Date.now(), now.getTime() + 1)), cards: cards.length ? (cards as unknown as Prisma.InputJsonValue) : undefined } })] : []),
    prismadb.aiChat.update({ where: { id: chatId }, data: { lastAt: new Date(), messageCount: { increment: text ? 2 : 1 } } }),
  ]);
  if (!text) return NextResponse.json({ chatId, error: UNAVAILABLE }, { status: 503 });
  return NextResponse.json({ chatId, reply: { text, cards } });
}
