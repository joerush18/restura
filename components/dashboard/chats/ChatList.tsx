"use client";

import { useState } from "react";
import { ChevronDown, ShoppingBag } from "lucide-react";
import Busy from "@restura/components/custom/Busy";
import { Button } from "@restura/components/ui/button";
import { listChats, readChat, type ChatSummary } from "@restura/actions/ai/chat";
import { cn } from "@restura/lib/utils";

const when = (iso: string) => new Date(iso).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Guest chats, newest first. Open one to read it in place. */
export default function ChatList({ businessId, initial }: { businessId: string; initial: ChatSummary[] }) {
  const [chats, setChats] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [lines, setLines] = useState<Record<string, { role: string; text: string; at: string }[]>>({});
  const [more, setMore] = useState(initial.length === 30);
  const [loading, setLoading] = useState(false);

  const toggle = async (id: string) => {
    setOpen((o) => (o === id ? null : id));
    if (!lines[id]) {
      const got = await readChat(businessId, id).catch(() => []);
      setLines((l) => ({ ...l, [id]: got }));
    }
  };
  const loadMore = async () => {
    setLoading(true);
    const next = await listChats(businessId, chats[chats.length - 1]?.lastAt).catch(() => []);
    setChats((c) => [...c, ...next]);
    setMore(next.length === 30);
    setLoading(false);
  };

  if (!chats.length) return <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No guest chats yet.</p>;

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {chats.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => toggle(c.id)} aria-expanded={open === c.id} className="flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.preview || "(no message)"}</p>
                <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
                  {when(c.lastAt)} · {c.messages} messages{c.table ? ` · ${c.table}` : ""}
                </p>
              </div>
              {c.ordered && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                  Led to an order
                </span>
              )}
              <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 transition-transform", open === c.id && "rotate-180")} aria-hidden />
            </button>
            {open === c.id && (
              <div className="space-y-2 bg-muted/30 px-5 py-4">
                {!lines[c.id] ? (
                  <Busy>Loading…</Busy>
                ) : (
                  lines[c.id].map((m) => (
                    <p key={m.at + m.role} className={cn("max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2 text-sm", m.role === "guest" ? "ml-auto bg-primary text-primary-foreground" : "bg-card")}>
                      <span className="sr-only">{m.role === "guest" ? "Guest: " : "Assistant: "}</span>
                      {m.text}
                    </p>
                  ))
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {more && (
        <Button variant="outline" className="rounded-full" onClick={loadMore} disabled={loading}>
          {loading ? <Busy>Loading…</Busy> : "Show older chats"}
        </Button>
      )}
    </div>
  );
}
