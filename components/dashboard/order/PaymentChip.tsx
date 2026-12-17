import { cn } from "@restura/lib/utils";
import { paymentLabel } from "@restura/lib/payments/rules";

/** Paid online / Paid · cash / Unpaid / Refunded / Refund failed, as a small pill. */
export default function PaymentChip({ paymentStatus, paymentMethod, className }: { paymentStatus: string; paymentMethod: string | null; className?: string }) {
  const tone =
    paymentStatus === "PAID"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      : paymentStatus === "REFUND_FAILED"
        ? "bg-destructive/10 text-destructive"
        : paymentStatus === "REFUNDED"
          ? "bg-muted text-muted-foreground"
          : "bg-amber-500/15 text-amber-800 dark:text-amber-300";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold", tone, className)}>
      {paymentLabel({ paymentStatus, paymentMethod })}
    </span>
  );
}
