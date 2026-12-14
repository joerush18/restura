import React from "react";

import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div>
      <SignIn
        appearance={{
          variables: {
            colorPrimary: "#047857",
            colorText: "#202420",
            colorTextSecondary: "#6B7268",
            colorBackground: "#FFFFFF",
            colorInputBackground: "#FAFAF8",
            colorInputText: "#202420",
            borderRadius: "0.625rem",
          },
          elements: {
            formButtonPrimary: "hidden",
            dividerRow: "hidden",
            form: "hidden",
            rootBox: "mx-auto w-full",
            card: "shadow-elevated border border-border rounded-lg bg-card m-0 p-8 w-full",
            headerTitle: "text-foreground text-2xl font-bold",
            headerSubtitle: "text-muted-foreground",
            socialButtonsBlockButton:
              "border border-border rounded-lg hover:bg-muted transition-colors duration-200",
            socialButtonsBlockButtonText: "text-foreground font-medium",
            footerActionLink: "text-primary hover:text-primary/80",
            footerActionText: "text-muted-foreground",
          },
        }}
      />
    </div>
  );
}
