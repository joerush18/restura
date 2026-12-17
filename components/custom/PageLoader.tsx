import { Utensils } from "lucide-react";
import { cn } from "@restura/lib/utils";

/**
 * The one whole-page loading screen: the logo in a spinning ring, with a short message.
 * Lists use skeleton rows instead; buttons use a small Loader2 spinner.
 */
export default function PageLoader({ message = "Just a moment…", fullScreen = false }: { message?: string; fullScreen?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex items-center justify-center bg-background", fullScreen ? "h-dvh w-full" : "min-h-[60vh] w-full")}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex h-14 w-14 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-border" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-primary border-t-transparent motion-reduce:animate-none" />
          <Utensils className="h-5 w-5 text-primary" aria-hidden />
        </div>
        <p className="text-sm font-medium text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
