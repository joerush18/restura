"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarDays, Receipt, Star, XCircle } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { cn } from "@restura/lib/utils";
import { showErrorToast } from "@restura/lib/utils/toast-utils";
import { actOnNotification } from "@restura/actions/notifications/action";
import type { NotificationView } from "@restura/services/notification.service";

const ICONS: Record<string, { icon: typeof Receipt; tone: string }> = {
  ORDER: { icon: Receipt, tone: "bg-primary/10 text-primary" },
  ORDER_CANCELLED: { icon: XCircle, tone: "bg-destructive/10 text-destructive" },
  BOOKING: { icon: CalendarDays, tone: "bg-chart-3/10 text-chart-3" },
  REVIEW: { icon: Star, tone: "bg-warning/15 text-warning" },
};

/** Bell and Notifications page keep their own lists; this keeps them in step. */
const SYNC = "restura:notifications-changed";
export const announceChange = (source: string) => window.dispatchEvent(new CustomEvent(SYNC, { detail: source }));
export function onOtherChange(source: string, fn: () => void) {
  const handler = (e: Event) => (e as CustomEvent).detail !== source && fn();
  window.addEventListener(SYNC, handler);
  return () => window.removeEventListener(SYNC, handler);
}

export function timeAgo(iso: string, now = Date.now()) {
  const min = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h ago`;
  return new Date(iso).toLocaleDateString([], { day: "numeric", month: "short" });
}

/** Run an alert's button; returns the updated note (action closed, marked read). */
export async function runAction(note: NotificationView, action: "accept" | "confirm" | "decline") {
  try {
    const { changed } = await actOnNotification(note.id, action);
    if (!changed) showErrorToast("Already handled", "Someone has already dealt with this one.");
    return { ...note, action: null, read: true };
  } catch {
    showErrorToast("Couldn't update", "Nothing was changed. Please try again.");
    return note;
  }
}

/** One alert: what happened, when, and its button(s) while a decision is still open. */
export default function NotificationItem({
  note,
  onChange,
  onOpen,
}: {
  note: NotificationView;
  onChange: (n: NotificationView) => void;
  onOpen?: (n: NotificationView) => void;
}) {
  const [busy, setBusy] = useState(false);
  const { icon: Icon, tone } = ICONS[note.kind] ?? ICONS.ORDER;

  const act = async (action: "accept" | "confirm" | "decline") => {
    setBusy(true);
    onChange(await runAction(note, action));
    setBusy(false);
  };

  return (
    <div
      className={cn(
        "group relative flex gap-3 rounded-2xl p-3 transition-colors focus-within:bg-muted",
        note.read ? "hover:bg-muted" : "bg-primary/5 hover:bg-primary/10"
      )}
    >
      <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full", tone)}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={note.href}
          onClick={() => onOpen?.(note)}
          // The link covers the whole item, so anywhere on it opens the order/booking/review.
          className="block focus-visible:outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-semibold text-foreground underline-offset-4 group-hover:underline">{note.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(note.createdAt)}</span>
          </span>
          <span className="mt-0.5 block line-clamp-2 text-sm text-muted-foreground">{note.body}</span>
        </Link>
        {note.action && (
          <div className="relative z-10 mt-2 flex gap-2">
            <Button size="sm" className="h-9 rounded-full px-4" disabled={busy} onClick={() => act(note.action!)}>
              {note.action === "accept" ? "Accept order" : "Confirm"}
            </Button>
            {note.action === "confirm" && (
              <Button size="sm" variant="outline" className="h-9 rounded-full px-4" disabled={busy} onClick={() => act("decline")}>
                Decline
              </Button>
            )}
          </div>
        )}
      </div>
      {!note.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
    </div>
  );
}
