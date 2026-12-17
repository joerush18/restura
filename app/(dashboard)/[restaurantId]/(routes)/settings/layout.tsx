import SettingsNav from "@restura/components/dashboard/settings/SettingsNav";

export default function SettingsLayout({ children, params }: { children: React.ReactNode; params: { restaurantId: string } }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your restaurant&apos;s details, hours, alerts and look.</p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
        <aside className="min-w-0 md:sticky md:top-24 md:self-start">
          <SettingsNav restaurantId={params.restaurantId} />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
