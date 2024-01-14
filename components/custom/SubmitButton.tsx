import React from "react";
import { Button } from "@restura/components/ui/button";
import { Loader } from "lucide-react";
import { cn } from "@restura/lib/utils";

interface SubmitButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading: boolean;
  label?: string;
  disabled?: boolean;
}

const SubmitButton = ({
  label = "SUBMIT",
  loading,
  className,
  ...props
}: SubmitButtonProps) => {
  return (
    <Button
      type="submit"
      className={cn("mt-4 font-bold text-sm", className)}
      {...props}
    >
      {label}
      {loading ? <Loader className="ml-2 h-4 w-4 animate-spin" /> : ""}
    </Button>
  );
};

export default SubmitButton;
