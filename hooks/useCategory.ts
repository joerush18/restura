import { zodResolver } from "@hookform/resolvers/zod";
import categorySchema, {
  CategoryValue,
} from "@restura/lib/schema/categorySchema";
import { useForm } from "react-hook-form";

const useCategory = () => {
  const form = useForm<CategoryValue>({
    resolver: zodResolver(categorySchema),
    defaultValues: { title: "", description: "" },
  });

  return {
    form,
  };
};

export default useCategory;
