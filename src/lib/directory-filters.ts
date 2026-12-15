import type { DirectoryFilters } from '@/types/marketplace'

const sortValues = ['rating', 'price_asc', 'price_desc', 'experience', 'newest'] as const

export function parseDirectoryFilters(params: URLSearchParams): DirectoryFilters {
  const sort = params.get('sort')
  const page = Number(params.get('page') ?? '1')
  const day = params.get('day')
  const modeParam = params.get('mode')
  const mode = modeParam === 'online' || modeParam === 'in_person' ? modeParam : ''
  return {
    query: params.get('q') ?? '',
    subjectId: params.get('subject') ?? '',
    educationLevelId: params.get('level') ?? '',
    mode,
    minPrice: params.get('min') ?? '',
    maxPrice: params.get('max') ?? '',
    minExperience: params.get('experience') ?? '',
    minRating: params.get('rating') ?? '',
    city: params.get('city') ?? '',
    dayOfWeek: day && /^[0-6]$/.test(day) ? day : '',
    sort: sortValues.includes(sort as (typeof sortValues)[number])
      ? (sort as DirectoryFilters['sort'])
      : 'rating',
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
  }
}

export function filtersToSearchParams(filters: DirectoryFilters) {
  const params = new URLSearchParams()
  if (filters.query.trim()) params.set('q', filters.query.trim())
  if (filters.subjectId) params.set('subject', filters.subjectId)
  if (filters.educationLevelId) params.set('level', filters.educationLevelId)
  if (filters.mode) params.set('mode', filters.mode)
  if (filters.minPrice.trim()) params.set('min', filters.minPrice.trim())
  if (filters.maxPrice.trim()) params.set('max', filters.maxPrice.trim())
  if (filters.minExperience.trim()) params.set('experience', filters.minExperience.trim())
  if (filters.minRating.trim()) params.set('rating', filters.minRating.trim())
  if (filters.city.trim()) params.set('city', filters.city.trim())
  if (filters.dayOfWeek) params.set('day', filters.dayOfWeek)
  if (filters.sort !== 'rating') params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

export function activeFilterCount(filters: DirectoryFilters) {
  return [
    filters.query,
    filters.subjectId,
    filters.educationLevelId,
    filters.mode,
    filters.minPrice,
    filters.maxPrice,
    filters.minExperience,
    filters.minRating,
    filters.city,
    filters.dayOfWeek,
  ].filter(Boolean).length
}
