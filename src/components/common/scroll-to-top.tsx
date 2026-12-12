import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    // Hash navigation is handled after the lazy destination mounts.
    if (!hash) {
      window.scrollTo(0, 0)
    }
  }, [hash, pathname])

  return null
}
