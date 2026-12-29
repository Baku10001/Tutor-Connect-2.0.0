import type { ReactNode } from 'react'

type RevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  once?: boolean
  amount?: number
}

/**
 * Content renders immediately. The props remain accepted so existing sections
 * keep their layout contract without adding scroll-triggered motion.
 */
export function Reveal({ children, className }: RevealProps) {
  return <div className={className}>{children}</div>
}

type FloatingCardProps = {
  children: ReactNode
  className?: string
  delay?: number
  duration?: number
  distance?: number
}

export function FloatingCard({ children, className }: FloatingCardProps) {
  return <div className={className}>{children}</div>
}
