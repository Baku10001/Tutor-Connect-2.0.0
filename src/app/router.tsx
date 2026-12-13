/* oxlint-disable react/only-export-components */
import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import { GuestOnly } from '@/components/auth/guest-only'
import { RequireAuth } from '@/components/auth/require-auth'
import { RootLayout } from '@/layouts/root-layout'
import { AuthLayout } from '@/layouts/auth-layout'
import { MarketingLayout } from '@/layouts/marketing-layout'
import { RouteErrorPage } from '@/pages/route-error'

const HomePage = lazy(() => import('@/pages/home'))
const FindTutorsPage = lazy(() => import('@/pages/find-tutors'))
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
    ],
  },
])
