"use client";

import { useClerk } from "@clerk/nextjs";

/** Signs out, then back to sign-in so they can use the invited email. */
export default function SwitchAccount({ back }: { back: string }) {
  const { signOut } = useClerk();
  return (
    <button
      type="button"
      onClick={() => signOut(() => window.location.assign(`/sign-in?redirect_url=${encodeURIComponent(back)}`))}
      className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
    >
      Sign in with another email
    </button>
  );
}
