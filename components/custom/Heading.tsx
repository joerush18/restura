import React from "react";
import { cn } from "@restura/lib/utils";

const Heading = ({
  title,
  subtitle,
  className,
  children,
  actions,
  ...props
}: {
  title: string;
  subtitle: string;
  className?: React.HtmlHTMLAttributes<HTMLDivElement>["className"];
  children?: React.ReactNode;
  /** Optional toolbar (buttons) rendered on the right of the title */
  actions?: React.ReactNode;
}) => {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
      {...props}
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {subtitle} {children}
        </p>
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </div>
  );
};

export default Heading;
