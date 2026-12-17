import type { Metadata } from "next";
import Link from "next/link";
import { requireAccess } from "@restura/lib/auth/access";
import prismadb from "@restura/lib/prismadb";
import Heading from "@restura/components/custom/Heading";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import ChatList from "@restura/components/dashboard/chats/ChatList";
import { listChats } from "@restura/actions/ai/chat";
import { can } from "@restura/lib/plans/features";
import { chatsThisMonth } from "@restura/lib/ai/usage";

export const metadata: Metadata = { title: "Guest chats · Restura" };
export const dynamic = "force-dynamic";

export default async function ChatsPage({ params }: { params: { restaurantId: string } }) {
  await requireAccess(params.restaurantId, "customers.view");
  const b = await prismadb.business.findUnique({ where: { id: params.restaurantId }, select: { plan: true, planUntil: true, aiChatOn: true } });
  const now = new Date();
  if (!b || !can(b, "aiChat", now)) return <UpgradeCard feature="aiChat" className="mt-8" />;
  const [month, chats] = await Promise.all([chatsThisMonth(params.restaurantId, now), listChats(params.restaurantId)]);
  return (
    <div className="space-y-6">
      <Heading title="Guest chats" subtitle="What guests asked your website assistant. Kept for 30 days." />
      <p className="text-sm text-muted-foreground tabular-nums">
        This month: {month.chats} {month.chats === 1 ? "chat" : "chats"} · {month.ordered} led to an order
      </p>
      {!b.aiChatOn && (
        <p className="rounded-2xl border border-border bg-card p-4 text-sm">
          The assistant is off.{" "}
          <Link href={`/${params.restaurantId}/settings/assistant`} className="font-medium underline underline-offset-4">
            Switch it on in Settings
          </Link>
        </p>
      )}
      <ChatList businessId={params.restaurantId} initial={chats} />
    </div>
  );
}
