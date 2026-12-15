import { z } from 'zod'

const emptyToNull = (value: unknown) => {
  if (value === '' || value === null || value === undefined) return null
  return value
}

const optionalText = (max: number) =>
  z.preprocess(emptyToNull, z.string().trim().max(max).nullable())

const optionalInteger = (min: number, max: number) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? null : Number(value)),
    z.number().int().min(min).max(max).nullable(),
  )

const optionalPositive = () =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? null : Number(value)),
    z.number().positive().max(1000000).nullable(),
  )

export const tutorBasicsSchema = z.object({
  full_name: z.string().trim().min(2, 'Use at least 2 characters.').max(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((value) => value === '' || /^[+0-9 ()-]{7,20}$/.test(value), {
      message: 'Use 7–20 digits and standard phone symbols.',
    }),
  alternate_email: z
    .string()
    .trim()
    .max(254)
    .refine((value) => value === '' || z.string().email().safeParse(value).success, {
      message: 'Enter a valid email address.',
    }),
  city: optionalText(120),
  area: optionalText(160),
  timezone: z.string().trim().min(1).max(80),
  headline: z.string().trim().max(160),
  experience_years: z.coerce
    .number({ error: 'Enter a number of years.' })
    .int('Use whole years.')
    .min(0)
    .max(60),
  intro_video_url: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === '' || /^https:\/\/\S+$/i.test(value), {
      message: 'Use a secure https:// video link.',
    }),
  bio: z.string().trim().max(4000),
  teaching_methodology: z.string().trim().max(2000),
})

export type TutorBasicsValues = z.infer<typeof tutorBasicsSchema>

export const qualificationSchema = z
  .object({
    institution: z.string().trim().min(2, 'Add the institution.').max(160),
    qualification: z.string().trim().min(2, 'Add the qualification.').max(160),
    field_of_study: z.string().trim().max(160),
    start_year: optionalInteger(1950, 2100),
    end_year: optionalInteger(1950, 2100),
    description: z.string().trim().max(2000),
  })
  .superRefine((values, context) => {
    if (values.start_year && values.end_year && values.end_year < values.start_year) {
      context.addIssue({
        code: 'custom',
        path: ['end_year'],
        message: 'The end year cannot be before the start year.',
      })
    }
  })

export type QualificationValues = z.infer<typeof qualificationSchema>

export const teachingModeSchema = z
  .object({
    is_enabled: z.boolean(),
    hourly_rate: z.preprocess(
      (value) => (value === '' || value === null || value === undefined ? null : Number(value)),
      z.number().positive('Enter a rate greater than zero.').max(1000000).nullable(),
    ),
    default_duration_minutes: z.coerce.number().int().min(30).max(240),
    min_duration_minutes: z.coerce.number().int().min(30).max(240),
    max_duration_minutes: z.coerce.number().int().min(30).max(240),
    duration_step_minutes: z.coerce.number().int().min(15).max(120),
    online_description: z.string().trim().max(2000),
    max_students_per_session: z.coerce.number().int().min(1).max(20),
    travel_available: z.boolean(),
    student_visits: z.boolean(),
    external_meeting_allowed: z.boolean(),
    max_travel_km: optionalPositive(),
    travel_fee: z.coerce.number().min(0).max(1000000),
    service_area_notes: z.string().trim().max(1000),
  })
  .superRefine((values, context) => {
    if (values.is_enabled && values.hourly_rate === null) {
      context.addIssue({
        code: 'custom',
        path: ['hourly_rate'],
        message: 'An enabled service needs an hourly rate.',
      })
    }
    if (values.min_duration_minutes > values.default_duration_minutes) {
      context.addIssue({
        code: 'custom',
        path: ['default_duration_minutes'],
        message: 'The default duration must be at least the minimum.',
      })
    }
    if (values.default_duration_minutes > values.max_duration_minutes) {
      context.addIssue({
        code: 'custom',
        path: ['max_duration_minutes'],
        message: 'The maximum duration must be at least the default.',
      })
    }
  })

export type TeachingModeValues = z.infer<typeof teachingModeSchema>

export const serviceAreaSchema = z.object({
  city: z.string().trim().min(2, 'Add the city.').max(120),
  area: z.string().trim().max(160),
  radius_km: optionalPositive(),
  travel_fee: z.coerce.number().min(0).max(1000000),
})

export type ServiceAreaValues = z.infer<typeof serviceAreaSchema>

export const availabilitySchema = z
  .object({
    teaching_mode_id: z.string().min(1, 'Choose a teaching service.'),
    day_of_week: z.coerce.number().int().min(0).max(6),
    start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a valid start time.'),
    end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a valid end time.'),
  })
  .refine((values) => values.end_time > values.start_time, {
    message: 'The end time must be after the start time.',
    path: ['end_time'],
  })

export type AvailabilityValues = z.infer<typeof availabilitySchema>

export const unavailabilitySchema = z
  .object({
    teaching_mode_id: z.string(),
    starts_at: z.string().min(1, 'Choose when the block starts.'),
    ends_at: z.string().min(1, 'Choose when the block ends.'),
    reason: z.string().trim().max(500),
  })
  .refine((values) => new Date(values.ends_at).getTime() > new Date(values.starts_at).getTime(), {
    message: 'The block must end after it starts.',
    path: ['ends_at'],
  })

export const certificateSchema = z.object({
  title: z.string().trim().min(2, 'Add a certificate title.').max(160),
  issuer: z.string().trim().max(160),
  issued_at: z.string(),
})

export type CertificateValues = z.infer<typeof certificateSchema>

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Choose a rating.').max(5),
  review_text: z.string().trim().max(2000),
})

export type ReviewValues = z.infer<typeof reviewSchema>

export const bookingRequestSchema = z.object({
  teaching_mode_id: z.string().min(1, 'Choose a teaching mode.'),
  subject_id: z.string().min(1, 'Choose a subject.'),
  education_level_id: z.string(),
  starts_at: z.string().min(1, 'Choose a start time.'),
  duration_minutes: z.coerce.number().int().min(30).max(240),
  location_type: z.enum(['online', 'student_place', 'tutor_place', 'external']),
  location_text: z.string().trim().max(500),
  student_notes: z.string().trim().max(1000),
})

export type BookingRequestValues = z.infer<typeof bookingRequestSchema>
