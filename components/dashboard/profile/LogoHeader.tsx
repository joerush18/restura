import { Edit, Camera, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import React from "react";

const LogoHeader = ({ url }: { url?: string }) => {
  return (
    <div className="mt-6">
      {/* Logo */}
      <div className="w-[140px] h-[120px] shadow-sm border-2 relative p-4  rounded-md hover:border-primary/20">
        <div className="absolute bg-white shadow-md p-2 rounded-full top-[-16px] right-[-8px] z-10 hover:bg-gray-200">
          <ImageIcon className="h-4 w-4 text-muted-foreground" />
        </div>
        <Image
          src={url ?? "/images/herbs-logo.png"}
          alt="logo"
          layout="fill"
          className="p-2 shadow-sm"
        />
      </div>
      <p className="text-xs mt-2 text-muted-foreground">
        Logo should be in 1:1 ratio for better viewing experience.
      </p>
    </div>
  );
};

export default LogoHeader;
