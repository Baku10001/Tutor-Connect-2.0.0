import { useEffect } from 'react'

type DocumentMeta = {
  title: string
  description?: string
  noIndex?: boolean
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }

  Object.entries(attrs).forEach(([key, value]) => element?.setAttribute(key, value))
}

export function useDocumentMeta({ title, description, noIndex = false }: DocumentMeta) {
  useEffect(() => {
    document.title = title === 'TutorConnect' ? title : `${title} · TutorConnect`

    if (description) {
      upsertMeta('meta[name="description"]', { name: 'description', content: description })
      upsertMeta('meta[property="og:description"]', {
        property: 'og:description',
        content: description,
      })
    }

    upsertMeta('meta[property="og:title"]', {
      property: 'og:title',
      content: document.title,
    })

    if (noIndex) {
      upsertMeta('meta[name="robots"]', { name: 'robots', content: 'noindex, nofollow' })
    } else {
      document.head.querySelector('meta[name="robots"]')?.remove()
    }
  }, [description, noIndex, title])
}
