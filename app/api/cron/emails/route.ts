import { NextResponse } from "next/server";
import prismadb from "@restura/lib/prismadb";
import { needsReminder, tomorrowIn } from "@restura/lib/email/rules";
import { retryFailed, sendReminder } from "@restura/services/email.service";
import { birthdayTreats } from "@restura/services/club.service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Daily (vercel.json crons): tomorrow's booking reminders, club birthday treats, then retry failed emails. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  // Only restaurants with a confirmed booking in the next two days need checking.
  const horizon = new Date(now.getTime() + 2 * 86_400_000);
  const businesses = await prismadb.business.findMany({
    where: { bookings: { some: { status: "CONFIRMED", bookingDate: { gte: new Date(now.getTime() - 86_400_000), lte: horizon } } } },
    select: { id: true, timeZone: true },
  });

  let reminders = 0;
  for (const b of businesses) {
    try {
      const tomorrow = tomorrowIn(b.timeZone, now);
      const due = await prismadb.booking.findMany({
        where: { businessId: b.id, status: "CONFIRMED", bookingDate: tomorrow },
        select: { id: true, status: true, createdAt: true, bookingDate: true },
      });
      for (const bk of due.filter((x) => needsReminder(x, tomorrow))) {
        await sendReminder(bk.id, tomorrow);
        reminders++;
      }
    } catch (e) {
      console.error("[email cron]", b.id, (e as Error).message);
    }
  }

  const birthdays = await birthdayTreats(now).catch((e) => (console.error("[email cron] birthdays", (e as Error).message), 0));
  const retried = await retryFailed().catch(() => 0);
  // Guest assistant chats are kept 30 days after the last message (guests are told so); messages cascade.
  const { count: chatsDeleted } = await prismadb.aiChat.deleteMany({ where: { lastAt: { lt: new Date(now.getTime() - 30 * 86_400_000) } } });

  return NextResponse.json({ reminders, birthdays, retried, chatsDeleted });
}
