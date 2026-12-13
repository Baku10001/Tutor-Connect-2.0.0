import type { ReactNode } from 'react'

export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800"
    >
      {children}
    </div>
  )
}
