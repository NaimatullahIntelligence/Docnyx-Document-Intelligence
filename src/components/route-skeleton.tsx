/**
 * Shared route skeleton pieces. Quiet, token-driven, transform/opacity
 * only; the global reduced-motion rule stills the pulse.
 */
export function SkeletonBar({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`rounded-full bg-muted ${className}`} />;
}

export function SkeletonCard({ className = "h-40" }: { className?: string }) {
  return (
    <div className={`rounded-xl border border-border bg-card p-5 ${className}`}>
      <div className="h-9 w-9 rounded-lg bg-muted" />
      <SkeletonBar className="mt-5 h-4 w-2/3" />
      <SkeletonBar className="mt-3 h-4 w-5/6" />
    </div>
  );
}

export function RouteSkeleton({
  variant,
}: {
  variant: "tools" | "cv" | "chat";
}) {
  return (
    <div className="container-page section-space" aria-busy="true">
      <div className="max-w-2xl animate-pulse space-y-4">
        <SkeletonBar className="h-4 w-32" />
        <SkeletonBar className="h-10 w-full rounded-lg" />
        <SkeletonBar className="h-4 w-3/5" />
      </div>
      {variant === "chat" ? (
        <div className="mt-12 max-w-3xl animate-pulse space-y-4">
          <SkeletonBar className="h-16 w-3/4 rounded-xl" />
          <SkeletonBar className="ms-auto h-16 w-2/3 rounded-xl" />
          <SkeletonBar className="h-16 w-4/5 rounded-xl" />
          <SkeletonBar className="mt-8 h-12 w-full rounded-xl" />
        </div>
      ) : (
        <div
          className={`mt-12 grid animate-pulse gap-4 sm:grid-cols-2 ${
            variant === "cv" ? "lg:grid-cols-4" : "lg:grid-cols-3"
          }`}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <SkeletonCard key={i} className={variant === "cv" ? "h-56" : "h-40"} />
          ))}
        </div>
      )}
    </div>
  );
}
