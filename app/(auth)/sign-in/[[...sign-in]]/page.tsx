import React from "react";

import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div>
      <SignIn
        appearance={{
          elements: {
            formButtonPrimary: "hidden",
            dividerRow: "hidden",
            form: "hidden",
            card: "shadow-md m-0 mt-[-60px]",
            footerActionLink: "text-primary hover:text-primary",
          },
        }}
      />
    </div>
  );
}
