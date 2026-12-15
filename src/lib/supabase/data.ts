type SupabaseErrorLike = { message: string; code?: string | null }

export class DataError extends Error {
  readonly code: string | null

  constructor(message: string, code: string | null = null) {
    super(message)
    this.name = 'DataError'
    this.code = code
  }
}

export function throwIfError(error: SupabaseErrorLike | null | undefined, fallback: string) {
  if (!error) return
  throw new DataError(error.message || fallback, error.code ?? null)
}

export function toMessage(error: unknown, fallback: string) {
  if (error instanceof DataError) return error.message
  if (error instanceof Error && error.message) {
    if (/fetch|network/i.test(error.message)) {
      return 'Could not reach the TutorConnect data service. Check your connection and try again.'
    }
    return error.message
  }
  return fallback
}

export function formatMoney(value: number | null | undefined, currency = 'NPR') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  const amount = Number(value)
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString('en')}`
  }
}

export function formatDate(value: string | null | undefined, options?: Intl.DateTimeFormatOptions) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en', options ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(
    date,
  )
}

export function formatDateTime(value: string | null | undefined) {
  return formatDate(value, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatTime(value: string | null | undefined) {
  return formatDate(value, { hour: 'numeric', minute: '2-digit' })
}

export function formatDayAndTime(value: string | null | undefined) {
  return formatDate(value, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function initials(fullName: string | null | undefined) {
  if (!fullName) return 'TC'
  return (
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'TC'
  )
}

export function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

export function safeStorageName(fileName: string) {
  const cleaned = fileName
    .normalize('NFKD')
    .replace(/[^\w.\- ]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
  return cleaned.slice(-120) || 'file'
}

export function isUuid(value: string | null | undefined) {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
  )
}

export function clampPage(page: number, pageSize: number, total: number) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  return Math.min(Math.max(1, page), lastPage)
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}
