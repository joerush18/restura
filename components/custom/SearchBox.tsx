import React from "react";
import { Input } from "@restura/components/ui/input";
import { SearchIcon } from "lucide-react";

const SearchBox = () => {
  return (
    <div className="flex-1 min-w-[500px] border border-border p-4 rounded-md flex items-center space-x-1 pl-3 h-9">
      <SearchIcon className="text-muted-foreground h-4 w-4 shrink-0 " />
      <Input
        placeholder="Search..."
        className="w-full border-none outline-none ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 font-sm text-muted-foreground shadow-none cursor-text "
      />
    </div>
  );
};

export default SearchBox;
