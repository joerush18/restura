import React from "react";
import { cn } from "@restura/lib/utils";

type Tone = "success" | "warning" | "info" | "danger" | "neutral" | "primary";

const TONE_CLASSES: Record<Tone, { pill: string; dot: string }> = {
  success: { pill: "bg-success/10 text-success", dot: "bg-success" },
  warning: { pill: "bg-warning/10 text-warning", dot: "bg-warning" },
  info: { pill: "bg-info/10 text-info", dot: "bg-info" },
  danger: { pill: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
  neutral: { pill: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  primary: { pill: "bg-accent text-accent-foreground", dot: "bg-primary" },
};

/** Order + booking statuses share one colour language across the app. */
const STATUS_TONE: Record<string, Tone> = {
  PENDING: "warning",
  CONFIRMED: "info",
  SEATED: "primary",
  PREPARING: "primary",
  READY: "success",
  DELIVERED: "neutral",
  COMPLETED: "success",
  CANCELLED: "danger",
  NO_SHOW: "danger",
  AVAILABLE: "success",
  OCCUPIED: "danger",
  RESERVED: "warning",
};

export const formatStatus = (status: string) =>
  status
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

const StatusBadge = ({
  status,
  tone,
  className,
  children,
}: {
  status: string;
  tone?: Tone;
  className?: string;
  children?: React.ReactNode;
}) => {
  const t = TONE_CLASSES[tone ?? STATUS_TONE[status.toUpperCase()] ?? "neutral"];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        t.pill,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} aria-hidden />
      {children ?? formatStatus(status)}
    </span>
  );
};

export default StatusBadge;
