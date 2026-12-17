import { NextResponse } from "next/server";
import { ClubError } from "@restura/services/club.service";
import { logError } from "@restura/lib/utils/error-handler";

/** Runs a club request: ClubError → 400 with its message, anything else → 500. */
export async function handle(fn: (body: Record<string, unknown>) => Promise<unknown>, req: Request) {
  try {
    const body = (await req.json().catch(() => null)) ?? {};
    return NextResponse.json((await fn(body)) ?? { ok: true });
  } catch (e) {
    if (e instanceof ClubError) return NextResponse.json({ error: e.message }, { status: 400 });
    logError(e, "Club error");
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
