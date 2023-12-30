import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import RegisterSchema, {
  IRegisterValue,
} from "@restura/lib/schema/RegisterSchema";

const useRegister = () => {
  const form = useForm<IRegisterValue>({
    resolver: zodResolver(RegisterSchema),
  });

  return {
    form,
  };
};

export default useRegister;
