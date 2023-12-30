import { SignUp } from "@clerk/nextjs";
import React from "react";

const RegisterPage = () => {
  return (
    <div>
      <SignUp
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
};

export default RegisterPage;
