"use client";

import { useRouter } from "nextjs-toploader/app";
import { Button } from "@restura/components/ui/button";
import { ArrowLeft } from "lucide-react";

const GoBackButton = () => {
  const router = useRouter();
  return (
    <Button variant="link" onClick={() => router.back()} className="p-0">
      <ArrowLeft className="hover:text-primary h-4 w-4 text-muted-forground mr-2" />
      Go back
    </Button>
  );
};

export default GoBackButton;
