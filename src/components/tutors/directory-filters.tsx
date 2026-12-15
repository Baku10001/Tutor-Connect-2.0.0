import { SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { activeFilterCount } from '@/lib/directory-filters'
import { cn } from '@/lib/utils'
import type {
  DirectoryFilters,
  EducationLevelOption,
  SubjectOption,
} from '@/types/marketplace'
import { dayLabels } from '@/types/marketplace'

type DirectoryFiltersPanelProps = {
  filters: DirectoryFilters
  subjects: SubjectOption[]
  levels: EducationLevelOption[]
  onChange: (next: DirectoryFilters) => void
  onReset: () => void
  disabled?: boolean
  loading?: boolean
  className?: string
}

export function DirectoryFiltersPanel({
  filters,
  subjects,
  levels,
  onChange,
  onReset,
  disabled = false,
  loading = false,
  className,
}: DirectoryFiltersPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const [draft, setDraft] = useState({
    query: filters.query,
    city: filters.city,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    minExperience: filters.minExperience,
    minRating: filters.minRating,
  })

  useEffect(() => {
    setDraft({
      query: filters.query,
      city: filters.city,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      minExperience: filters.minExperience,
      minRating: filters.minRating,
    })
  }, [
    filters.city,
    filters.minExperience,
    filters.minPrice,
    filters.maxPrice,
    filters.minRating,
    filters.query,
  ])

  const activeCount = activeFilterCount(filters)

  function applyDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onChange({ ...filters, ...draft, page: 1 })
  }

  function patch(patchValue: Partial<DirectoryFilters>) {
    onChange({ ...filters, ...patchValue, page: 1 })
  }

  return (
    <aside
      className={cn(
        'rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft lg:sticky lg:top-24',
        className,
      )}
      aria-label="Tutor filters"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-brand-violet">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-extrabold text-brand-ink">Filters</h2>
            <p className="text-[11px] text-muted-foreground">
              {activeCount > 0 ? `${activeCount} active` : 'Narrow the directory'}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="lg:hidden"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
        >
          {expanded ? 'Hide' : 'Show'}
        </Button>
      </div>

      <form
        onSubmit={applyDraft}
        className={cn('mt-5 space-y-4', !expanded && 'hidden lg:block')}
      >
        <fieldset disabled={disabled} className="space-y-4 disabled:opacity-60">
          <FormField label="Tutor or keyword" htmlFor="filter-query">
            <Input
              id="filter-query"
              type="search"
              value={draft.query}
              onChange={(event) => setDraft((current) => ({ ...current, query: event.target.value }))}
              placeholder="Name, subject, or focus"
            />
          </FormField>

          <FormField label="Subject" htmlFor="filter-subject">
            <Select
              id="filter-subject"
              value={filters.subjectId}
              onChange={(event) => patch({ subjectId: event.target.value })}
            >
              <option value="">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Education level" htmlFor="filter-level">
            <Select
              id="filter-level"
              value={filters.educationLevelId}
              onChange={(event) => patch({ educationLevelId: event.target.value })}
            >
              <option value="">All levels</option>
              {levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Teaching mode" htmlFor="filter-mode">
            <Select
              id="filter-mode"
              value={filters.mode}
              onChange={(event) =>
                patch({ mode: event.target.value as DirectoryFilters['mode'] })
              }
            >
              <option value="">Online or in person</option>
              <option value="online">Online only</option>
              <option value="in_person">In person only</option>
            </Select>
          </FormField>

          <FormField label="City or area" htmlFor="filter-city">
            <Input
              id="filter-city"
              value={draft.city}
              onChange={(event) => setDraft((current) => ({ ...current, city: event.target.value }))}
              placeholder="e.g. Kathmandu"
            />
          </FormField>

          <FormField label="Available on" htmlFor="filter-day">
            <Select
              id="filter-day"
              value={filters.dayOfWeek}
              onChange={(event) => patch({ dayOfWeek: event.target.value })}
            >
              <option value="">Any day</option>
              {dayLabels.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </Select>
          </FormField>

          <div>
            <p className="text-xs font-semibold text-brand-ink">Hourly price</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Input
                aria-label="Minimum price"
                inputMode="numeric"
                placeholder="Min"
                value={draft.minPrice}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, minPrice: event.target.value }))
                }
              />
              <Input
                aria-label="Maximum price"
                inputMode="numeric"
                placeholder="Max"
                value={draft.maxPrice}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, maxPrice: event.target.value }))
                }
              />
            </div>
          </div>

          <FormField label="Minimum experience" htmlFor="filter-experience">
            <Select
              id="filter-experience"
              value={filters.minExperience}
              onChange={(event) => patch({ minExperience: event.target.value })}
            >
              <option value="">Any experience</option>
              <option value="1">1+ years</option>
              <option value="3">3+ years</option>
              <option value="5">5+ years</option>
              <option value="10">10+ years</option>
            </Select>
          </FormField>

          <FormField label="Minimum rating" htmlFor="filter-rating">
            <Select
              id="filter-rating"
              value={filters.minRating}
              onChange={(event) => patch({ minRating: event.target.value })}
            >
              <option value="">Any rating</option>
              <option value="3">3.0+</option>
              <option value="4">4.0+</option>
              <option value="4.5">4.5+</option>
            </Select>
          </FormField>

          <Button type="submit" variant="default" className="w-full">
            Apply keyword
          </Button>
        </fieldset>

        {activeCount > 0 ? (
          <Button type="button" variant="outline" className="w-full" onClick={onReset}>
            <X aria-hidden="true" />
            Clear all filters
          </Button>
        ) : null}

        {disabled ? (
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {loading
              ? 'Loading subject and level options…'
              : 'Filters are disabled because the tutor directory is not connected in this build.'}
          </p>
        ) : null}
      </form>
    </aside>
  )
}
