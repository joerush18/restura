"use client";

import { useState } from "react";
import Link from "next/link";
import { Switch } from "@restura/components/ui/switch";
import UpgradeCard from "@restura/components/dashboard/plan/UpgradeCard";
import { usePlan } from "@restura/components/dashboard/plan/PlanProvider";
import { setAiChat } from "@restura/actions/ai/chat";
import { showErrorToast } from "@restura/lib/utils/toast-utils";

/** Settings → Guest assistant: one switch. Free sees the upgrade card. */
export default function AssistantSetting({ businessId, initialOn, ready }: { businessId: string; initialOn: boolean; ready: boolean }) {
  const [on, setOn] = useState(initialOn);
  const pro = usePlan().can("aiChat");
  if (!pro) return <UpgradeCard feature="aiChat" />;

  const toggle = async (next: boolean) => {
    setOn(next);
    const r = await setAiChat(businessId, next).catch(() => ({ ok: false, message: "Please try again." }));
    if (!r.ok) {
      setOn(!next);
      showErrorToast("Couldn't change that", r.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-card p-5">
        <div>
          <p id="ai-chat-on" className="font-semibold">
            &ldquo;Ask us&rdquo; chat on your website
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Guests ask about dishes, hours and tables. It answers only from your menu and details, suggests dishes and adds them to the basket. Guests still check out and pay themselves, and it never books for them.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">Chats are kept for 30 days. Guests are told this in the chat.</p>
        </div>
        <Switch checked={on} onCheckedChange={toggle} disabled={!ready} aria-labelledby="ai-chat-on" />
      </div>
      {!ready && <p className="text-sm text-muted-foreground">The assistant isn&apos;t available on this server yet.</p>}
      <p className="text-sm">
        <Link href={`/${businessId}/chats`} className="font-medium underline underline-offset-4">
          Read guest chats
        </Link>
      </p>
    </div>
  );
}
