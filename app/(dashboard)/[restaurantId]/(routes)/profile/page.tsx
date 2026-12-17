import { redirect } from "next/navigation";

// Profile moved into Settings; keep old links working.
export default function ProfilePage({ params }: { params: { restaurantId: string } }) {
  redirect(`/${params.restaurantId}/settings`);
}
