/** Shown only to the owner while they preview a template on their own site. */
export default function PreviewBanner({ name, businessId }: { name: string; businessId: string }) {
  return (
    <div role="status" className="fixed inset-x-0 bottom-0 z-[60] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-foreground px-4 py-3 text-sm text-background">
      <span>Previewing {name}. Only you can see this.</span>
      <a
        href={`/api/storefront/preview?b=${encodeURIComponent(businessId)}&t=off`}
        className="font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background"
      >
        Stop preview
      </a>
    </div>
  );
}
