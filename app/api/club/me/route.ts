import { ClubError, clubPage, leaveClub, updateMember } from "@restura/services/club.service";
import { cleanMemberInput } from "@restura/lib/club/member";
import { handle } from "../handle";

export const dynamic = "force-dynamic";

/** The signed-in member's club page data (null when signed out). */
export const POST = (req: Request) => handle(async (b) => ({ club: await clubPage(b.businessId as string) }), req);

/** Name, birthday and "deals by email". */
export const PATCH = (req: Request) =>
  handle(async (b) => {
    const r = cleanMemberInput(b);
    if (!r.ok) throw new ClubError(r.error);
    await updateMember(b.businessId as string, r.value);
  }, req);

/** Leave the club: deletes the member, their codes and unused rewards. Orders stay. */
export const DELETE = (req: Request) => handle(async (b) => void (await leaveClub(b.businessId as string)), req);
