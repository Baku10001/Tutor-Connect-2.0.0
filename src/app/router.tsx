/* oxlint-disable react/only-export-components */
import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import { GuestOnly } from '@/components/auth/guest-only'
import { RequireAuth } from '@/components/auth/require-auth'
import { RequireRole } from '@/components/auth/require-role'
import { DashboardLayout } from '@/layouts/dashboard-layout'
import { RootLayout } from '@/layouts/root-layout'
import { AuthLayout } from '@/layouts/auth-layout'
import { MarketingLayout } from '@/layouts/marketing-layout'
import { RouteErrorPage } from '@/pages/route-error'

const HomePage = lazy(() => import('@/pages/home'))
const FindTutorsPage = lazy(() => import('@/pages/find-tutors'))
const TutorProfilePage = lazy(() => import('@/pages/tutor-profile'))
const HowItWorksPage = lazy(() => import('@/pages/how-it-works'))
const BecomeTutorPage = lazy(() => import('@/pages/become-a-tutor'))
const AboutPage = lazy(() => import('@/pages/about'))
const ContactPage = lazy(() => import('@/pages/contact'))
const TermsPage = lazy(() => import('@/pages/terms'))
const PrivacyPage = lazy(() => import('@/pages/privacy'))
const DesignSystemPage = lazy(() => import('@/pages/design-system'))
const AccountPage = lazy(() => import('@/pages/account'))
const NotFoundPage = lazy(() => import('@/pages/not-found'))

const LoginPage = lazy(() => import('@/pages/login'))
const RegisterPage = lazy(() => import('@/pages/register'))
const StudentRegisterPage = lazy(() => import('@/pages/register-student'))
const TutorRegisterPage = lazy(() => import('@/pages/register-tutor'))
const ForgotPasswordPage = lazy(() => import('@/pages/forgot-password'))
const ResetPasswordPage = lazy(() => import('@/pages/reset-password'))
const VerifyEmailPage = lazy(() => import('@/pages/verify-email'))

const StudentDashboardPage = lazy(() => import('@/pages/student-dashboard'))
const StudentOnboardingPage = lazy(() => import('@/pages/student-onboarding'))
const StudentFavouritesPage = lazy(() => import('@/pages/student-favourites'))
const StudentMaterialsPage = lazy(() => import('@/pages/student-materials'))
const StudentAssignmentsPage = lazy(() => import('@/pages/student-assignments'))
const StudentProgressPage = lazy(() => import('@/pages/student-progress'))
const BookTutorPage = lazy(() => import('@/pages/book-tutor'))
const StudentBookingsPage = lazy(() =>
  import('@/pages/bookings').then((module) => ({ default: module.StudentBookingsPage })),
)
const TutorDashboardPage = lazy(() => import('@/pages/tutor-dashboard'))
const TutorWorkspacePage = lazy(() => import('@/pages/tutor-workspace'))
const TutorAvailabilityPage = lazy(() => import('@/pages/tutor-availability'))
const TutorStudentsPage = lazy(() => import('@/pages/tutor-students'))
const TutorMaterialsPage = lazy(() => import('@/pages/tutor-materials'))
const TutorAssignmentsPage = lazy(() => import('@/pages/tutor-assignments'))
const TutorProgressPage = lazy(() => import('@/pages/tutor-progress'))
const TutorReviewsPage = lazy(() => import('@/pages/tutor-reviews'))
const TutorPaymentsPage = lazy(() => import('@/pages/tutor-payments'))
const TutorBookingsPage = lazy(() =>
  import('@/pages/bookings').then((module) => ({ default: module.TutorBookingsPage })),
)
const MessagesPage = lazy(() => import('@/pages/messages'))
const NotificationsPage = lazy(() => import('@/pages/notifications'))
const SettingsPage = lazy(() => import('@/pages/settings'))
const ClassroomPage = lazy(() => import('@/pages/classroom'))

const AdminDashboardPage = lazy(() => import('@/pages/admin/admin-dashboard'))
const AdminVerificationsPage = lazy(() => import('@/pages/admin/admin-verifications'))
const AdminUsersPage = lazy(() => import('@/pages/admin/admin-users'))
const AdminSubjectsPage = lazy(() => import('@/pages/admin/admin-subjects'))
const AdminBookingsPage = lazy(() => import('@/pages/admin/admin-bookings'))
const AdminReviewsPage = lazy(() => import('@/pages/admin/admin-reviews'))
const AdminReportsPage = lazy(() => import('@/pages/admin/admin-reports'))
const AdminStatsPage = lazy(() => import('@/pages/admin/admin-stats'))
const AdminSettingsPage = lazy(() => import('@/pages/admin/admin-settings'))
const AdminAuditPage = lazy(() => import('@/pages/admin/admin-audit'))
const AdminSecurityPage = lazy(() => import('@/pages/admin/admin-security'))

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <MarketingLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'find-tutors', element: <FindTutorsPage /> },
          { path: 'tutors/:tutorId', element: <TutorProfilePage /> },
          { path: 'how-it-works', element: <HowItWorksPage /> },
          { path: 'become-a-tutor', element: <BecomeTutorPage /> },
          { path: 'about', element: <AboutPage /> },
          { path: 'contact', element: <ContactPage /> },
          { path: 'terms', element: <TermsPage /> },
          { path: 'privacy', element: <PrivacyPage /> },
          { path: 'design-system', element: <DesignSystemPage /> },
          {
            element: <RequireAuth />,
            children: [{ path: 'account', element: <AccountPage /> }],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'register', element: <RegisterPage /> },
              { path: 'register/student', element: <StudentRegisterPage /> },
              { path: 'register/tutor', element: <TutorRegisterPage /> },
            ],
          },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
          { path: 'reset-password', element: <ResetPasswordPage /> },
          { path: 'verify-email', element: <VerifyEmailPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <DashboardLayout />,
            children: [
              {
                path: 'student',
                element: <RequireRole allow={['student']} />,
                children: [
                  { index: true, element: <StudentDashboardPage /> },
                  { path: 'find-tutors', element: <FindTutorsPage /> },
                  { path: 'onboarding', element: <StudentOnboardingPage /> },
                  { path: 'book/:tutorId', element: <BookTutorPage /> },
                  { path: 'bookings', element: <StudentBookingsPage /> },
                  { path: 'favourites', element: <StudentFavouritesPage /> },
                  { path: 'materials', element: <StudentMaterialsPage /> },
                  { path: 'assignments', element: <StudentAssignmentsPage /> },
                  { path: 'progress', element: <StudentProgressPage /> },
                ],
              },
              {
                path: 'tutor',
                element: <RequireRole allow={['tutor']} />,
                children: [
                  { index: true, element: <TutorDashboardPage /> },
                  { path: 'onboarding', element: <TutorWorkspacePage onboarding /> },
                  { path: 'profile', element: <TutorWorkspacePage /> },
                  { path: 'availability', element: <TutorAvailabilityPage /> },
                  { path: 'bookings', element: <TutorBookingsPage /> },
                  { path: 'students', element: <TutorStudentsPage /> },
                  { path: 'materials', element: <TutorMaterialsPage /> },
                  { path: 'assignments', element: <TutorAssignmentsPage /> },
                  { path: 'progress', element: <TutorProgressPage /> },
                  { path: 'reviews', element: <TutorReviewsPage /> },
                  { path: 'payments', element: <TutorPaymentsPage /> },
                ],
              },
              {
                path: 'admin',
                element: <RequireRole allow={['admin']} />,
                children: [
                  { index: true, element: <AdminDashboardPage /> },
                  { path: 'verifications', element: <AdminVerificationsPage /> },
                  { path: 'users', element: <AdminUsersPage /> },
                  { path: 'subjects', element: <AdminSubjectsPage /> },
                  { path: 'bookings', element: <AdminBookingsPage /> },
                  { path: 'reviews', element: <AdminReviewsPage /> },
                  { path: 'reports', element: <AdminReportsPage /> },
                  { path: 'stats', element: <AdminStatsPage /> },
                  { path: 'settings', element: <AdminSettingsPage /> },
                  { path: 'audit', element: <AdminAuditPage /> },
                  { path: 'security', element: <AdminSecurityPage /> },
                ],
              },
              { path: 'messages', element: <MessagesPage /> },
              { path: 'notifications', element: <NotificationsPage /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: 'classroom/:bookingId', element: <ClassroomPage /> },
            ],
          },
        ],
      },
    ],
  },
])
