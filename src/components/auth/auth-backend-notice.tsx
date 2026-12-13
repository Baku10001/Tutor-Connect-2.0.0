import { TriangleAlert } from 'lucide-react'

/**
 * Shown when no browser-safe Supabase credentials exist. The forms stay disabled
 * so the site never pretends to create or authenticate an account.
 */
export function AuthBackendNotice() {
  return (
    <div role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
      <div className="flex gap-2.5">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold text-amber-950">
            Authentication backend is not configured for this build.
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-amber-900/80">
            Account forms stay disabled until the Supabase project URL and publishable key are
            added. No credentials are accepted or stored here.
          </p>
          {import.meta.env.DEV ? (
            <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-amber-900/70">
              Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart
              the dev server.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
