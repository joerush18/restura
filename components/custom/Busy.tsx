import { Loader2 } from "lucide-react";

/** The one in-button loading look: a small spinner before the "…ing" text. */
export default function Busy({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
      {children}
    </span>
  );
}
