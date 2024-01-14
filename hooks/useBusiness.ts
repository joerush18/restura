import { usePathname } from "next/navigation";

const useBusiness = () => {
  const pathname = usePathname();
  const businessId = pathname.split("/")[1];
  return {
    businessId,
  };
};

export default useBusiness;
