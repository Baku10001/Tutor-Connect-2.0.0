import type { AppRole } from '@/types/auth'

export const workspaceRoleCopy: Record<AppRole, { label: string; description: string }> = {
  student: { label: 'Student workspace', description: 'Bookings, progress, and saved tutors.' },
  tutor: { label: 'Tutor workspace', description: 'Services, schedule, and student learning.' },
  admin: {
    label: 'Administration',
    description: 'Verification, moderation, and platform health.',
  },
}
