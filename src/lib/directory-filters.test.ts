import { describe, expect, it } from 'vitest'

import {
  activeFilterCount,
  filtersToSearchParams,
  parseDirectoryFilters,
} from '@/lib/directory-filters'
import type { DirectoryFilters } from '@/types/marketplace'

const defaults: DirectoryFilters = {
  query: '',
  subjectId: '',
  educationLevelId: '',
  mode: '',
  minPrice: '',
  maxPrice: '',
  minExperience: '',
  minRating: '',
  city: '',
  dayOfWeek: '',
  sort: 'rating',
  page: 1,
}

describe('parseDirectoryFilters', () => {
  it('reads every supported filter from the URL', () => {
    const filters = parseDirectoryFilters(
      new URLSearchParams(
        'q=maths&subject=subject-1&level=level-2&mode=in_person&min=1000&max=2500&experience=3&rating=4.5&city=Kathmandu&day=2&sort=price_asc&page=3',
      ),
    )

    expect(filters).toEqual({
      query: 'maths',
      subjectId: 'subject-1',
      educationLevelId: 'level-2',
      mode: 'in_person',
      minPrice: '1000',
      maxPrice: '2500',
      minExperience: '3',
      minRating: '4.5',
      city: 'Kathmandu',
      dayOfWeek: '2',
      sort: 'price_asc',
      page: 3,
    })
  })

  it('ignores invalid mode, day, sort, and page values', () => {
    const filters = parseDirectoryFilters(
      new URLSearchParams('mode=hybrid&day=9&sort=random&page=-4'),
    )

    expect(filters.mode).toBe('')
    expect(filters.dayOfWeek).toBe('')
    expect(filters.sort).toBe('rating')
    expect(filters.page).toBe(1)
  })

  it('normalises decimal page values to an integer', () => {
    expect(parseDirectoryFilters(new URLSearchParams('page=2.9')).page).toBe(2)
  })
})

describe('filtersToSearchParams', () => {
  it('omits defaults and trims user-entered values', () => {
    const params = filtersToSearchParams({
      ...defaults,
      query: '  physics  ',
      city: '  Lalitpur ',
    })

    expect(params.toString()).toBe('q=physics&city=Lalitpur')
  })

  it('round-trips a complete filter set', () => {
    const filters: DirectoryFilters = {
      ...defaults,
      query: 'chemistry',
      subjectId: 'subject-1',
      educationLevelId: 'level-2',
      mode: 'online',
      minPrice: '800',
      maxPrice: '2000',
      minExperience: '5',
      minRating: '4',
      city: 'Pokhara',
      dayOfWeek: '5',
      sort: 'experience',
      page: 4,
    }

    expect(parseDirectoryFilters(filtersToSearchParams(filters))).toEqual(filters)
  })
})

describe('activeFilterCount', () => {
  it('counts filters but not sorting or pagination', () => {
    expect(
      activeFilterCount({
        ...defaults,
        mode: 'online',
        city: 'Kathmandu',
        sort: 'newest',
        page: 3,
      }),
    ).toBe(2)
  })
})
