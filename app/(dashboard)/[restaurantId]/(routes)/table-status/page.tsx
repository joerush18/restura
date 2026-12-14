import FloorPlan from "@restura/components/dashboard/floor/FloorPlan";

export default function FloorPlanPage({ params }: { params: { restaurantId: string } }) {
  return <FloorPlan restaurantId={params.restaurantId} />;
}
