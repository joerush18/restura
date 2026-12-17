"use client";
import { createPortal } from "react-dom";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Volume2, VolumeX } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@restura/components/ui/popover";
import { toast } from "@restura/components/ui/use-toast";
import { ToastAction } from "@restura/components/ui/toast";
import { useLiveEvents } from "@restura/components/dashboard/live/LiveFeedProvider";
import { getNotifications, markNotificationsRead } from "@restura/actions/notifications/action";
import { playNotificationSound } from "@restura/lib/utils/notification-sound";
import type { NotificationView } from "@restura/services/notification.service";
import NotificationItem, { announceChange, onOtherChange, runAction } from "./NotificationItem";

const SOUND_KEY = "soundSettings";
const SHOWN = 6;

/** Navbar bell: saved alerts, their buttons, one toast + one sound per new batch. */
export default function NotificationBell({ restaurantId, className }: { restaurantId: string; className?: string }) {
  const [notes, setNotes] = useState<NotificationView[]>([]);
  const [unread, setUnread] = useState(0);
  const [sound, setSound] = useState(true);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    if (!restaurantId) return;
    getNotifications(restaurantId)
      .then((r) => {
        setNotes(r.items);
        setUnread(r.unread);
      })
      .catch(() => {});
  }, [restaurantId]);

  useEffect(() => {
    load();
    try {
      setSound(JSON.parse(localStorage.getItem(SOUND_KEY) || "{}").soundEnabled !== false);
    } catch {
      // keep default
    }
  }, [load]);

  useEffect(() => onOtherChange("bell", load), [load]);

  // Opening refreshes, so buttons disappear for orders handled elsewhere (e.g. the kitchen board).
  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const notesRef = useRef(notes);
  notesRef.current = notes;
  const update = (n: NotificationView) => {
    const wasUnread = notesRef.current.find((x) => x.id === n.id)?.read === false;
    setNotes((prev) => prev.map((x) => (x.id === n.id ? n : x)));
    if (wasUnread && n.read) setUnread((u) => Math.max(0, u - 1));
    announceChange("bell");
  };

  useLiveEvents(({ newNotifications }) => {
    if (!newNotifications.length) return;
    const fresh = [...newNotifications].reverse(); // newest first
    setNotes((prev) => [...fresh, ...prev.filter((p) => !fresh.some((f) => f.id === p.id))]);
    setUnread((u) => u + fresh.length);
    if (sound) playNotificationSound();

    const top = fresh[0];
    const more = fresh.length - 1;
    const t = toast({
      title: top.title,
      description: more > 0 ? `${top.body} · and ${more} more` : top.body,
      duration: 8000,
      action: top.action ? (
        <ToastAction
          altText={top.action === "accept" ? "Accept order" : "Confirm booking"}
          onClick={async () => {
            update(await runAction(top, top.action!));
            t.dismiss();
          }}
        >
          {top.action === "accept" ? "Accept" : "Confirm"}
        </ToastAction>
      ) : undefined,
    });
  });

  const markAll = async () => {
    setNotes((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
    await markNotificationsRead(restaurantId, "all").catch(() => load());
    announceChange("bell");
  };

  const toggleSound = () => {
    setSound(!sound);
    localStorage.setItem(SOUND_KEY, JSON.stringify({ soundEnabled: !sound }));
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      {/* Blur the page behind the panel. Portalled: the navbar's own blur would trap a fixed overlay inside it. */}
      {open &&
        createPortal(
          <div
            aria-hidden
            className="fixed inset-0 z-40 bg-background/40 backdrop-blur-sm animate-in fade-in-0 duration-200"
          />,
          document.body
        )}
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className={className} aria-label={`Notifications, ${unread} unread`}>
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground ring-2 ring-card">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} className="z-50 w-[min(28rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl p-0 shadow-elevated">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-base font-semibold">
            Notifications{unread > 0 && <span className="ml-1.5 font-normal text-muted-foreground">· {unread} unread</span>}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full"
              onClick={toggleSound}
              aria-label={sound ? "Turn alert sound off" : "Turn alert sound on"}
              aria-pressed={sound}
            >
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            {unread > 0 && (
              <Button variant="ghost" size="sm" className="h-9 rounded-full px-3 text-xs" onClick={markAll}>
                Mark all read
              </Button>
            )}
          </div>
        </div>
        <div className="max-h-[min(34rem,calc(100dvh-10rem))] space-y-1 overflow-y-auto border-y border-border p-2">
          {notes.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Bell className="h-5 w-5 text-muted-foreground" aria-hidden />
              </span>
              <p className="text-sm font-medium">You&apos;re all caught up</p>
              <p className="text-xs text-muted-foreground">New orders, bookings and reviews show up here.</p>
            </div>
          ) : (
            notes.slice(0, SHOWN).map((n) => (
              <NotificationItem
                key={n.id}
                note={n}
                onChange={update}
                onOpen={(x) => {
                  setOpen(false);
                  if (!x.read) {
                    update({ ...x, read: true });
                    markNotificationsRead(restaurantId, [x.id])
                      .then(() => announceChange("bell"))
                      .catch(() => {});
                  }
                }}
              />
            ))
          )}
        </div>
        <Link
          href={`/${restaurantId}/notifications`}
          onClick={() => setOpen(false)}
          className="block py-3 text-center text-sm font-semibold text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          View all notifications
        </Link>
      </PopoverContent>
    </Popover>
  );
}
