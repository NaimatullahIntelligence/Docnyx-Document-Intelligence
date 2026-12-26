/**
 * Route-level loading state: a quiet skeleton in the page rhythm so
 * navigation feels smooth instead of blank. Transform/opacity only,
 * and the global reduced-motion rule stills the pulse.
 */
export default function Loading() {
  return (
    <div className="container-page section-space" aria-busy="true">
      <div className="max-w-2xl animate-pulse space-y-4">
        <div className="h-4 w-32 rounded-full bg-muted" />
        <div className="h-10 w-full rounded-lg bg-muted" />
        <div className="h-10 w-2/3 rounded-lg bg-muted" />
        <div className="h-4 w-5/6 rounded-full bg-muted" />
        <div className="h-4 w-3/5 rounded-full bg-muted" />
      </div>
      <div className="mt-12 grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded-xl border border-border bg-card p-5">
            <div className="h-9 w-9 rounded-lg bg-muted" />
            <div className="mt-5 h-4 w-2/3 rounded-full bg-muted" />
            <div className="mt-3 h-4 w-5/6 rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
