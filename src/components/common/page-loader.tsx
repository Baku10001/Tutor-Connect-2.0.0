export function PageLoader() {
  return (
    <div
      className="flex min-h-[60svh] items-center justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="relative flex size-12 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-brand-lavender/60" />
          <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-brand-violet motion-safe:animate-spin" />
          <span className="size-2.5 rounded-full bg-brand-violet" />
        </span>
        <p className="text-sm font-medium text-muted-foreground">Loading TutorConnect…</p>
      </div>
    </div>
  )
}
