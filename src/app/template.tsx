/**
 * A subtle, fast enter transition for route content. Transform and opacity only,
 * so it stays on the compositor; the global reduced-motion rule disables it.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
