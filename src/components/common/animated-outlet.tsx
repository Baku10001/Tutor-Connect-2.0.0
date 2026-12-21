import { AnimatePresence, m } from 'motion/react'
import { useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'

/**
 * Animates route changes without remounting the surrounding layout.
 * `mode="wait"` keeps outgoing and incoming pages from overlapping.
 */
export function AnimatedOutlet() {
  const location = useLocation()
  const outlet = useOutlet()

  /**
   * The layout wraps lazy routes in Suspense, so this effect runs only after the
   * destination page has mounted. Waiting for a frame also lets transformed
   * sections settle before the browser measures the anchor.
   */
  useEffect(() => {
    if (!location.hash) return

    const targetId = decodeURIComponent(location.hash.slice(1))
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(targetId)

      if (target) {
        target.scrollIntoView({ block: 'start' })
      } else {
        window.scrollTo(0, 0)
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [location.hash, location.pathname])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        className="min-h-full w-full"
      >
        {outlet}
      </m.div>
    </AnimatePresence>
  )
}
