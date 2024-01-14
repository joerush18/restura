import React, { Children } from "react";

const Heading = ({
  title,
  subtitle,
  className,
  children,
  ...props
}: {
  title: string;
  subtitle: string;
  className?: React.HtmlHTMLAttributes<HTMLDivElement>["className"];
  children?: React.ReactNode;
}) => {
  return (
    <div className={className} {...props}>
      <p className="text-xl font-bold">{title}</p>
      <p className="text-xs text-muted-foreground">
        {subtitle} {children}
      </p>
    </div>
  );
};

export default Heading;
