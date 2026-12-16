const legacyMessagePath = /^\/(?:tutor|student)\/messages\/([0-9a-f-]{36})$/i

/**
 * Sanitizes a stored notification link for the SPA router. Legacy message
 * notifications stored role-prefixed paths that have no matching route, so
 * normalize them to the real Messages page query parameter.
 */
export function normalizeNotificationHref(href: string | null | undefined) {
  if (!href || !href.startsWith('/') || href.startsWith('//')) return null
  const legacy = href.match(legacyMessagePath)
  if (legacy?.[1]) return `/messages?conversation=${legacy[1]}`
  return href
}
