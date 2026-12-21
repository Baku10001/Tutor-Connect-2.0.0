import { describe, expect, it } from 'vitest'

import { filterTutorStudents } from '@/lib/tutor-students'

const students = [
  { student_id: '1', full_name: 'QA Student', city: null, sessions: 1 },
  { student_id: '2', full_name: 'Barsha Timsina', city: 'Dudhe', sessions: 2 },
  { student_id: '3', full_name: 'Dipika Khanal', city: 'Kathmandu', sessions: 1 },
]

describe('filterTutorStudents', () => {
  it('returns every student when the query is blank', () => {
    expect(filterTutorStudents(students, '')).toEqual(students)
    expect(filterTutorStudents(students, '   ')).toEqual(students)
  })

  it('matches student names without regard to case or surrounding spaces', () => {
    expect(filterTutorStudents(students, '  qa student ')).toEqual([students[0]])
    expect(filterTutorStudents(students, 'TIM')).toEqual([students[1]])
  })

  it('matches listed cities and ignores students without a city', () => {
    expect(filterTutorStudents(students, 'kathmandu')).toEqual([students[2]])
    expect(filterTutorStudents(students, 'dud')).toEqual([students[1]])
  })

  it('returns no students when nothing matches the name or city', () => {
    expect(filterTutorStudents(students, 'zzznomatch')).toEqual([])
  })
})
