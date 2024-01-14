import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Business } from "@prisma/client";
import ProfileSchema, {
  IProfileValue,
} from "@restura/lib/schema/ProfileSchema";

const useProfile = (business: Business) => {
  const form = useForm<IProfileValue>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      address: business.address ?? "",
      country: business.country ?? "",
      email: business.email,
      name: business.name ?? "",
      phone: business.phone ?? "",
      type: business.type ?? "",
      description: business.description ?? "",
    },
  });
  return {
    form,
  };
};

export default useProfile;
