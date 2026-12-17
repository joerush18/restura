"use client";

import { useEffect, useRef } from "react";
import { floorStamp } from "@restura/actions/floor/action";

const EVERY_MS = 5_000;

/**
 * Calls onChange when any table, order or bill changes, checking every 5 seconds while the tab is in
 * view and right away when it comes back into view.
 * shortcut: polling; swap for realtime push (Pusher/Ably) when that lands.
 */
export function useFloorChanges(businessId: string, onChange: () => void) {
  const last = useRef<string | null>(null);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    last.current = null;
    let stopped = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const s = await floorStamp(businessId);
        if (stopped) return;
        if (last.current !== null && s !== last.current) cb.current();
        last.current = s;
      } catch {
        // offline or signed out: try again on the next tick
      }
    };
    check();
    const id = setInterval(check, EVERY_MS);
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [businessId]);
}
