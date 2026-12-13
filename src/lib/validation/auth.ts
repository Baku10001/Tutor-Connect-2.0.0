import { z } from 'zod'

import { emailSchema, fullNameSchema, passwordSchema, phoneSchema } from '@/lib/validation/common'

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(72, 'Passwords cannot exceed 72 characters.'),
})

export const studentRegisterSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    phone: phoneSchema,
    educationLevel: z.string().min(1, 'Choose your education level.'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

export const tutorRegisterSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    phone: phoneSchema.refine((value) => value.length > 0, 'Enter a phone number tutors can be reached on.'),
    profileSummary: z
      .string()
      .trim()
      .min(40, 'Write at least 40 characters about your teaching approach.')
      .max(1_000, 'Keep your summary under 1,000 characters.'),
    subjects: z.array(z.string()).min(1, 'Choose at least one subject.'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

export const resendVerificationSchema = z.object({
  email: emailSchema,
})

export type LoginValues = z.infer<typeof loginSchema>
export type StudentRegisterValues = z.infer<typeof studentRegisterSchema>
export type TutorRegisterValues = z.infer<typeof tutorRegisterSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
export type ResendVerificationValues = z.infer<typeof resendVerificationSchema>
