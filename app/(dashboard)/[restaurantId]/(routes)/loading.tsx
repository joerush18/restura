import PageLoader from "@restura/components/custom/PageLoader";

// Shown inside the dashboard (sidebar and top bar stay) while a page loads.
export default function Loading() {
  return <PageLoader message="Getting things ready…" />;
}
