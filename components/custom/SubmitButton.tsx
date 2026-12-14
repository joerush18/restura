import React, { useState, useEffect } from "react";
import { Button } from "@restura/components/ui/button";
import { Loader, Check, Save } from "lucide-react";
import { cn } from "@restura/lib/utils";

interface SubmitButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading: boolean;
  label?: string;
  disabled?: boolean;
  success?: boolean;
}

const SubmitButton = ({
  label = "SUBMIT",
  loading,
  className,
  success = false,
  ...props
}: SubmitButtonProps) => {
  const [showSuccess, setShowSuccess] = useState(false);

  // Handle success state animation
  useEffect(() => {
    if (success && !loading) {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [success, loading]);

  return (
    <Button
      type="submit"
      className={cn(
        "w-full mt-4 font-medium text-base rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground shadow-soft py-2.5 px-4 transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2",
        // Success state styling
        showSuccess && "bg-success hover:bg-success/90",
        className
      )}
      {...props}
    >
      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-2">
          <Loader className="mr-2 h-4 w-4 animate-spin" />
          <span>Saving...</span>
        </div>
      )}

      {/* Success state */}
      {showSuccess && (
        <div className="flex items-center gap-2">
          <Check className="mr-2 h-4 w-4" />
          <span>Saved!</span>
        </div>
      )}

      {/* Default state */}
      {!loading && !showSuccess && (
        <div className="flex items-center gap-2">
          <Save className="mr-2 h-4 w-4" />
          <span>{label}</span>
        </div>
      )}
    </Button>
  );
};

export default SubmitButton;
