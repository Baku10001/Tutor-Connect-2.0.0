export type TutorStudentSearchRow = {
  full_name: string
  city: string | null
}

/** Filters the tutor's real student list by student name or listed city. */
export function filterTutorStudents<T extends TutorStudentSearchRow>(
  students: readonly T[],
  query: string,
): T[] {
  const search = query.trim().toLowerCase()
  if (!search) return [...students]

  return students.filter(
    (student) =>
      student.full_name.toLowerCase().includes(search) ||
      (student.city ?? '').toLowerCase().includes(search),
  )
}
