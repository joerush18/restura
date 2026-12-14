/**
 * Dashboard live updates (components/dashboard/live/LiveFeedProvider.tsx).
 * One shared, cheap "anything changed since…?" check replaces per-page polling.
 * Push via Pusher/Ably is planned later; these keep polling light until then.
 */
export const LIVE_VISIBLE_MS = 30_000; // tab in view
export const LIVE_HIDDEN_MS = 120_000; // tab in background: slower, but alerts still ring
export const LIVE_MAX_BACKOFF_MS = 5 * 60_000; // after repeated errors
export const LIVE_OVERLAP_MS = 5_000; // re-read a little of the past so late commits aren't missed
