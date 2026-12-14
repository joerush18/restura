/**
 * How often dashboard pages re-fetch orders and bookings from the database.
 * Lowered to once an hour to cut database load; the data still loads fresh
 * on every page visit. Set back to e.g. 5_000 (5s) for near-live updates.
 */
export const POLL_INTERVAL_MS = 60 * 60 * 1000;
