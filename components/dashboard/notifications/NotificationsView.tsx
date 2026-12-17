"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import Heading from "@restura/components/custom/Heading";
import { Button } from "@restura/components/ui/button";
import { Card } from "@restura/components/ui/card";
import { Skeleton } from "@restura/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@restura/components/ui/alert-dialog";
import { cn } from "@restura/lib/utils";
import { useLiveEvents } from "@restura/components/dashboard/live/LiveFeedProvider";
import {
  deleteNotifications,
  getNotifications,
  markNotificationsRead,
  type NotificationFilter,
} from "@restura/actions/notifications/action";
import type { NotificationView } from "@restura/services/notification.service";
import NotificationItem, { announceChange, onOtherChange } from "./NotificationItem";
import Busy from "@restura/components/custom/Busy";

const FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "orders", label: "Orders" },
  { value: "bookings", label: "Bookings" },
  { value: "reviews", label: "Reviews" },
];

const matches = (n: NotificationView, f: NotificationFilter) =>
  f === "all" ||
  (f === "unread" && !n.read) ||
  (f === "orders" && (n.kind === "ORDER" || n.kind === "ORDER_CANCELLED")) ||
  (f === "bookings" && n.kind === "BOOKING") ||
  (f === "reviews" && n.kind === "REVIEW");

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
}

export default function NotificationsView({ restaurantId }: { restaurantId: string }) {
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [notes, setNotes] = useState<NotificationView[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(() => {
    setNotes(null);
    getNotifications(restaurantId, filter)
      .then((r) => {
        setNotes(r.items);
        setUnread(r.unread);
        setHasMore(r.hasMore);
      })
      .catch(() => setNotes([]));
  }, [restaurantId, filter]);

  useEffect(load, [load]);
  // Quiet refresh (no skeleton) when the bell changes something.
  useEffect(
    () =>
      onOtherChange("page", () =>
        getNotifications(restaurantId, filter)
          .then((r) => {
            setNotes(r.items);
            setUnread(r.unread);
            setHasMore(r.hasMore);
          })
          .catch(() => {})
      ),
    [restaurantId, filter]
  );

  useLiveEvents(({ newNotifications }) => {
    const fresh = [...newNotifications].reverse().filter((n) => matches(n, filter));
    setUnread((u) => u + newNotifications.length);
    if (fresh.length) setNotes((prev) => [...fresh, ...(prev ?? []).filter((p) => !fresh.some((f) => f.id === p.id))]);
  });

  const more = async () => {
    if (!notes?.length) return;
    setLoadingMore(true);
    try {
      const r = await getNotifications(restaurantId, filter, notes[notes.length - 1].createdAt);
      setNotes([...notes, ...r.items]);
      setHasMore(r.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  const change = (n: NotificationView) => {
    const old = notes?.find((x) => x.id === n.id);
    if (old && !old.read && n.read) setUnread((u) => Math.max(0, u - 1));
    setNotes((prev) => (prev ?? []).map((x) => (x.id === n.id ? n : x)));
    announceChange("page");
  };

  const open = (n: NotificationView) => {
    if (n.read) return;
    change({ ...n, read: true });
    markNotificationsRead(restaurantId, [n.id])
      .then(() => announceChange("page"))
      .catch(() => {});
  };

  const markAll = async () => {
    setNotes((prev) => (filter === "unread" ? [] : (prev ?? []).map((n) => ({ ...n, read: true }))));
    setUnread(0);
    await markNotificationsRead(restaurantId, "all").catch(load);
    announceChange("page");
  };

  const clearAll = async () => {
    setNotes([]);
    setUnread(0);
    setHasMore(false);
    await deleteNotifications(restaurantId, "all").catch(load);
    announceChange("page");
  };

  // Group consecutive alerts by day.
  const groups: { label: string; items: NotificationView[] }[] = [];
  for (const n of notes ?? []) {
    const label = dayLabel(n.createdAt);
    if (groups[groups.length - 1]?.label === label) groups[groups.length - 1].items.push(n);
    else groups.push({ label, items: [n] });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Heading title="Notifications" subtitle={unread ? `${unread} unread` : "You're all caught up"} />
        <div className="flex gap-2">
          <Button variant="outline" className="h-10 rounded-full" onClick={markAll} disabled={!unread}>
            <CheckCheck className="mr-2 h-4 w-4" aria-hidden />
            Mark all read
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="h-10 rounded-full text-muted-foreground" disabled={!notes?.length}>
                <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                Clear all
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear all notifications?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes every notification. Your orders, bookings and reviews stay as they are.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep them</AlertDialogCancel>
                <AlertDialogAction onClick={clearAll}>Clear all</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div role="tablist" aria-label="Filter notifications" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "h-10 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              filter === f.value
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
            {f.value === "unread" && unread > 0 && <span className="ml-1.5 tabular-nums">{unread}</span>}
          </button>
        ))}
      </div>

      {!notes ? (
        <Card className="space-y-3 p-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </Card>
      ) : notes.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Bell className="h-5 w-5 text-muted-foreground" aria-hidden />
          </span>
          <p className="font-semibold">Nothing here</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            {filter === "all" ? "New orders, bookings and reviews will show up here as they happen." : "No notifications match this filter."}
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g.label}</h2>
              <Card className="divide-y divide-border p-1.5">
                {g.items.map((n) => (
                  <NotificationItem key={n.id} note={n} onChange={change} onOpen={open} />
                ))}
              </Card>
            </section>
          ))}
          {hasMore && (
            <div className="text-center">
              <Button variant="outline" className="h-10 rounded-full" onClick={more} disabled={loadingMore}>
                {loadingMore ? <Busy>Loading…</Busy> : "Load older"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
