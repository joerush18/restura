"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  getActivitySince,
  type LiveBooking,
  type LiveOrder,
} from "@restura/actions/live/action";
import {
  LIVE_HIDDEN_MS,
  LIVE_MAX_BACKOFF_MS,
  LIVE_VISIBLE_MS,
} from "@restura/lib/configs/polling";
import type { NotificationView } from "@restura/services/notification.service";

export type LiveEvent = { newOrders: LiveOrder[]; newBookings: LiveBooking[]; newNotifications: NotificationView[] };
type Listener = (e: LiveEvent) => void;

type LiveFeed = {
  /** Bumps whenever an order is created or changed: refetch lists when it changes. */
  ordersVersion: number;
  bookingsVersion: number;
  /** Count of PENDING orders, or null until the first check returns. */
  pendingOrders: number | null;
  /** Ask for a check now (e.g. right after you changed something yourself). */
  refresh: () => void;
  /** Called with brand-new orders/bookings (not edits), for alerts. Returns unsubscribe. */
  subscribe: (fn: Listener) => () => void;
};

const LiveFeedContext = createContext<LiveFeed | null>(null);

/**
 * The dashboard's single source of live updates. Every page under the
 * dashboard layout shares it, so there is one cheap check instead of one
 * full download per component:
 *  - every 30s while the tab is visible, every 2 min in the background
 *  - immediately when you come back to the tab
 *  - backs off (up to 5 min) after errors
 */
export default function LiveFeedProvider({
  businessId,
  enabled = true,
  children,
}: {
  businessId: string;
  /** False for staff who can't see orders: nothing is fetched. */
  enabled?: boolean;
  children: React.ReactNode;
}) {
  const [ordersVersion, setOrdersVersion] = useState(0);
  const [bookingsVersion, setBookingsVersion] = useState(0);
  const [pendingOrders, setPendingOrders] = useState<number | null>(null);

  const cursor = useRef<string | null>(null);
  const baseline = useRef<number>(0); // anything created before the first check is not "new"
  const announced = useRef<Set<string>>(new Set()); // ids already alerted (overlap window repeats them)
  const listeners = useRef<Set<Listener>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const inFlight = useRef(false);
  const failures = useRef(0);
  const lastRun = useRef(0);
  const tickRef = useRef<() => void>(() => {});

  const schedule = useCallback(() => {
    clearTimeout(timer.current);
    const base = document.visibilityState === "visible" ? LIVE_VISIBLE_MS : LIVE_HIDDEN_MS;
    const delay = failures.current ? Math.min(base * 2 ** failures.current, LIVE_MAX_BACKOFF_MS) : base;
    timer.current = setTimeout(() => tickRef.current(), delay);
  }, []);

  const tick = useCallback(async () => {
    if (inFlight.current || !businessId || !enabled) return;
    inFlight.current = true;
    lastRun.current = Date.now();
    try {
      const res = await getActivitySince(businessId, cursor.current, new Date().getTimezoneOffset());
      const first = cursor.current === null;
      cursor.current = res.now;
      if (first) baseline.current = new Date(res.now).getTime();
      failures.current = 0;

      if (res.pendingOrders !== undefined) setPendingOrders(res.pendingOrders);
      if (res.orders.length) setOrdersVersion((v) => v + 1);
      if (res.bookings.length) setBookingsVersion((v) => v + 1);

      const fresh = <T extends { id: string; createdAt: string }>(items: T[]) =>
        items.filter((i) => {
          if (new Date(i.createdAt).getTime() < baseline.current - 1000) return false;
          if (announced.current.has(i.id)) return false;
          announced.current.add(i.id);
          return true;
        });
      const event = {
        newOrders: fresh(res.orders),
        newBookings: fresh(res.bookings),
        newNotifications: fresh(res.notifications),
      };
      if (announced.current.size > 500) announced.current = new Set(Array.from(announced.current).slice(-200));
      if (event.newOrders.length || event.newBookings.length || event.newNotifications.length) {
        listeners.current.forEach((fn) => fn(event));
      }
    } catch {
      failures.current += 1;
    } finally {
      inFlight.current = false;
      schedule();
    }
  }, [businessId, enabled, schedule]);

  tickRef.current = tick;

  useEffect(() => {
    // New restaurant id: start over.
    cursor.current = null;
    announced.current = new Set();
    failures.current = 0;
    tick();

    const onVisible = () => {
      if (document.visibilityState !== "visible") return schedule(); // switch to the slow cadence
      if (Date.now() - lastRun.current > 5_000) tick(); // back on the tab: check right away
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [tick, schedule]);

  const refresh = useCallback(() => {
    tick();
  }, [tick]);

  const subscribe = useCallback((fn: Listener) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  return (
    <LiveFeedContext.Provider value={{ ordersVersion, bookingsVersion, pendingOrders, refresh, subscribe }}>
      {children}
    </LiveFeedContext.Provider>
  );
}

export function useLiveFeed() {
  const ctx = useContext(LiveFeedContext);
  if (!ctx) throw new Error("useLiveFeed must be used inside LiveFeedProvider");
  return ctx;
}

/** Run `fn` for every batch of brand-new orders/bookings. Always calls the latest `fn`. */
export function useLiveEvents(fn: Listener) {
  const { subscribe } = useLiveFeed();
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => subscribe((e) => latest.current(e)), [subscribe]);
}
