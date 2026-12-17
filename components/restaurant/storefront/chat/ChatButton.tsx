"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Check, MessageCircle, Send, X } from "lucide-react";
import { cn } from "@restura/lib/utils";
import { useCart } from "@restura/components/restaurant/CartProvider";
import AddToCartButton from "@restura/components/restaurant/storefront/AddToCartButton";
import type { Card, CardDish } from "@restura/lib/ai/chat/rules";

type Message = { role: "guest" | "bot"; text: string; cards?: Card[] | null };

const GREETING = "Hi! Ask me about the menu, or tell me what you feel like.";
const CHIPS = ["What's popular?", "Something vegetarian", "When are you open?"];
const NOTICE = "Chats are saved for 30 days so the restaurant can improve. Please don't share personal details. For allergies, ask the staff.";
const UNAVAILABLE = "The assistant isn't available right now. You can still order from the menu.";
const money = (n: number) => `$${n.toFixed(2)}`;
const dayLabel = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });

/** "Ask us": the guest assistant. Suggests dishes, fills the basket, offers bookings; never orders or books itself. */
export default function ChatButton({ businessId, base, name }: { businessId: string; base: string; name: string }) {
  const storeKey = `restura-chat:${businessId}`;
  const addedKey = `restura-chat-added:${businessId}`;
  const table = useSearchParams().get("table");
  const { addMany } = useCart();
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      setChatId(localStorage.getItem(storeKey));
    } catch {
      /* storage blocked: the chat just won't survive a reload */
    }
  }, [storeKey]);

  // Load the saved chat the first time the panel opens.
  useEffect(() => {
    if (!open || loaded) return;
    setLoaded(true);
    if (!chatId) return;
    fetch(`/api/ai/chat?businessId=${businessId}&chatId=${chatId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => b?.messages && setMessages(b.messages))
      .catch(() => {});
  }, [open, loaded, chatId, businessId]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const markAdded = () => {
    try {
      sessionStorage.setItem(addedKey, "1");
    } catch {
      /* ignore */
    }
  };

  const send = async (raw: string) => {
    const message = raw.trim().slice(0, 500);
    if (!message || sending) return;
    setText("");
    setError("");
    setMessages((m) => [...m, { role: "guest", text: message }]);
    setSending(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, chatId, message, tableId: table }),
      });
      const body = await res.json().catch(() => ({}));
      if (body?.chatId && body.chatId !== chatId) {
        setChatId(body.chatId);
        try {
          localStorage.setItem(storeKey, body.chatId);
        } catch {
          /* ignore */
        }
      }
      if (!res.ok || !body?.reply) return setError(body?.error || UNAVAILABLE);
      const cards: Card[] = body.reply.cards ?? [];
      // Lines the assistant added go straight into the basket, priced by the server from the menu.
      for (const c of cards) {
        if (c.kind !== "added") continue;
        addMany(c.lines.map((l) => ({ id: l.key, menuId: l.menuId, name: l.name, price: l.unitPrice, quantity: l.quantity, options: l.options, optionLabel: l.label })));
        markAdded();
      }
      setMessages((m) => [...m, { role: "bot", text: body.reply.text, cards }]);
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="guest-chat"
        className={cn(
          "fixed bottom-24 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none lg:bottom-6 lg:right-6",
          open && "hidden sm:inline-flex"
        )}
      >
        {open ? <X className="h-5 w-5" aria-hidden /> : <MessageCircle className="h-5 w-5" aria-hidden />}
        {open ? "Close" : "Ask us"}
      </button>

      {open && (
        <section
          id="guest-chat"
          role="dialog"
          aria-label={`Chat with ${name}`}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className="fixed inset-0 z-50 flex flex-col bg-background text-foreground sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(38rem,calc(100vh-8rem))] sm:w-[24rem] sm:rounded-2xl sm:border sm:border-border sm:shadow-2xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <h2 className="truncate font-serif text-lg font-semibold">{name}</h2>
              <p className="text-xs text-muted-foreground">Ask about dishes, hours or a table</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </header>

          <div ref={listRef} aria-live="polite" className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <Bubble role="bot">{GREETING}</Bubble>
            {!messages.length && (
              <div className="flex flex-wrap gap-2">
                {CHIPS.map((c) => (
                  <button key={c} type="button" onClick={() => send(c)} className="h-10 rounded-full border border-border px-4 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {c}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              // Messages never move or get removed, so their position is a stable key.
              // eslint-disable-next-line react/no-array-index-key
              <div key={i} className="space-y-2">
                <Bubble role={m.role}>{m.text}</Bubble>
                {m.cards?.map((c, j) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <CardView key={j} card={c} base={base} onAdd={markAdded} />
                ))}
              </div>
            ))}
            {sending && (
              <p className="flex items-center gap-1 text-muted-foreground" aria-label="Typing">
                <span className="h-2 w-2 animate-bounce rounded-full bg-current motion-reduce:animate-none" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:150ms] motion-reduce:animate-none" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:300ms] motion-reduce:animate-none" />
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <form
            className="border-t border-border px-4 pb-4 pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <label htmlFor="guest-chat-input" className="sr-only">
              Your message
            </label>
            <div className="flex items-end gap-2">
              <textarea
                id="guest-chat-input"
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(text);
                  }
                }}
                rows={1}
                maxLength={500}
                placeholder="Ask about the menu…"
                className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-border bg-card px-4 py-2.5 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button type="submit" disabled={!text.trim() || sending} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Send className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <p className="mt-2 text-xs leading-snug text-muted-foreground">{NOTICE}</p>
          </form>
        </section>
      )}
    </>
  );
}

function Bubble({ role, children }: { role: "guest" | "bot"; children: React.ReactNode }) {
  return (
    <p className={cn("max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed", role === "guest" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
      {children}
    </p>
  );
}

function DishRow({ dish, onAdd }: { dish: CardDish; onAdd: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-2.5">
      {dish.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dish.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" loading="lazy" />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{dish.title}</p>
        <p className="text-sm tabular-nums text-muted-foreground">{money(dish.price)}</p>
      </div>
      {/* Capture: mark the basket as helped by the chat, whichever add path the button takes */}
      <div onClickCapture={onAdd}>
        <AddToCartButton dish={{ id: dish.id, title: dish.title, price: String(dish.price), description: dish.description, options: dish.options }} variant="compact" />
      </div>
    </li>
  );
}

function CardView({ card, base, onAdd }: { card: Card; base: string; onAdd: () => void }) {
  if (card.kind === "dishes" || card.kind === "pick") {
    const dishes = card.kind === "dishes" ? card.dishes : [card.dish];
    return (
      <div>
        {card.kind === "pick" && <p className="mb-1 text-xs text-muted-foreground">Choose your options for {card.dish.title}:</p>}
        <ul className="space-y-2">
          {dishes.map((d) => (
            <DishRow key={d.id} dish={d} onAdd={onAdd} />
          ))}
        </ul>
      </div>
    );
  }
  if (card.kind === "added") {
    return (
      <div className="rounded-2xl border border-border bg-card p-3 text-sm">
        <p className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
          <span>
            Added {card.lines.map((l) => `${l.quantity} × ${l.name}${l.label ? ` (${l.label})` : ""}`).join(", ")}
          </span>
        </p>
        <Link href={`${base}/order`} className="mt-2 inline-flex h-10 items-center rounded-full border border-border px-4 font-medium hover:bg-muted">
          View basket
        </Link>
      </div>
    );
  }
  return (
    <Link href={`${base}/reserve?date=${card.date}&guests=${card.guests}`} className="flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:bg-primary hover:text-primary-foreground">
      <CalendarDays className="h-4 w-4" aria-hidden />
      Book a table for {card.guests} on {dayLabel(card.date)}
    </Link>
  );
}
