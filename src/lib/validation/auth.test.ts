import { describe, expect, it } from 'vitest'

import {
  loginSchema,
  resetPasswordSchema,
  studentRegisterSchema,
  tutorRegisterSchema,
} from '@/lib/validation/auth'

const studentValues = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+977 9812345678',
  educationLevel: 'undergraduate',
  password: 'learning123',
  confirmPassword: 'learning123',
}

const tutorValues = {
  fullName: 'Grace Hopper',
  email: 'grace@example.com',
  phone: '+977 9812345678',
  profileSummary:
    'I teach mathematics and computer science with a patient, example-led approach for school and university students.',
  subjects: ['mathematics', 'computer-science'],
  password: 'teaching123',
  confirmPassword: 'teaching123',
}

describe('studentRegisterSchema', () => {
  it('accepts valid student details with an optional phone', () => {
    expect(studentRegisterSchema.safeParse(studentValues).success).toBe(true)
    expect(
      studentRegisterSchema.safeParse({ ...studentValues, phone: '' }).success,
    ).toBe(true)
  })

  it('rejects an invalid email, weak password, and mismatched confirmation', () => {
    const result = studentRegisterSchema.safeParse({
      ...studentValues,
      email: 'not-an-email',
      password: 'short',
      confirmPassword: 'different',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const fields = new Set(result.error.issues.map((issue) => issue.path[0]))
      expect(fields).toContain('email')
      expect(fields).toContain('password')
      expect(fields).toContain('confirmPassword')
    }
  })

  it('requires an education level', () => {
    const result = studentRegisterSchema.safeParse({ ...studentValues, educationLevel: '' })
    expect(result.success).toBe(false)
  })
})

describe('tutorRegisterSchema', () => {
  it('accepts a complete tutor registration', () => {
    expect(tutorRegisterSchema.safeParse(tutorValues).success).toBe(true)
  })

  it('requires a phone, a substantive summary, and at least one subject', () => {
    const result = tutorRegisterSchema.safeParse({
      ...tutorValues,
      phone: '',
      profileSummary: 'Too short.',
      subjects: [],
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const fields = new Set(result.error.issues.map((issue) => issue.path[0]))
      expect(fields).toContain('phone')
      expect(fields).toContain('profileSummary')
      expect(fields).toContain('subjects')
    }
  })
})

describe('login and reset schemas', () => {
  it('trims a login email and requires a password', () => {
    const parsed = loginSchema.safeParse({ email: '  ada@example.com  ', password: 'x' })
    expect(parsed.success).toBe(true)
    if (parsed.success) expect(parsed.data.email).toBe('ada@example.com')

    expect(loginSchema.safeParse({ email: 'ada@example.com', password: '' }).success).toBe(false)
  })

  it('requires matching new passwords', () => {
    const result = resetPasswordSchema.safeParse({
      password: 'newpass123',
      confirmPassword: 'newpass124',
    })
    expect(result.success).toBe(false)
    expect(
      resetPasswordSchema.safeParse({
        password: 'newpass123',
        confirmPassword: 'newpass123',
      }).success,
    ).toBe(true)
  })
})
