import NotificationsView from "@restura/components/dashboard/notifications/NotificationsView";

export default function NotificationsPage({ params }: { params: { restaurantId: string } }) {
  return <NotificationsView restaurantId={params.restaurantId} />;
}
