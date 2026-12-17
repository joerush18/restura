import { cn } from "@restura/lib/utils"

// Pill-shaped by default (text lines); big blocks pass rounded-2xl to match cards.
function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-full bg-primary/10", className)}
      {...props}
    />
  )
}

export { Skeleton }
