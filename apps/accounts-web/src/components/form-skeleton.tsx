// Shown for the split second while the server checks the session
export function FormSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
      <div className="h-8 w-40 rounded-md bg-muted" />
      <div className="mt-3 h-4 w-56 rounded-md bg-muted" />
      <div className="mt-10 space-y-6">
        <div className="h-10 rounded-lg bg-muted" />
        <div className="h-10 rounded-lg bg-muted" />
        <div className="h-10 rounded-lg bg-muted" />
      </div>
    </div>
  );
}
