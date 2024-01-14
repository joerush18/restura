import * as React from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@restura/components/ui/card";

export function CardWrapper({
  title,
  subtitle,
  children,
  footer,
  className,
  ...props
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: React.HtmlHTMLAttributes<HTMLDivElement>["className"];
}) {
  return (
    <Card {...props} className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
      <CardFooter className="flex justify-between">{footer}</CardFooter>
    </Card>
  );
}

export default CardWrapper;
