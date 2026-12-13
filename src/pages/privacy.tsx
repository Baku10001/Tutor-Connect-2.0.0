import { Link } from 'react-router-dom'

import { LegalDocument, type LegalSection } from '@/components/legal/legal-document'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const sections: LegalSection[] = [
  {
    id: 'scope',
    title: 'Scope of this policy',
    body: (
      <>
        <p>
          This policy explains how TutorConnect handles personal information across the public site,
          the account features that are implemented, and the tutoring and verification features
          that are still being built.
        </p>
        <p>
          This is a project-stage summary. It does not yet name the operating entity, data regions,
          retention periods, or a monitored privacy contact. A reviewed policy will replace it before
          public launch. Until then, treat the account system as a development preview.
        </p>
      </>
    ),
  },
  {
    id: 'data-we-collect',
    title: 'Information we collect',
    body: (
      <>
        <p>
          <strong>Collected now, when you create an account:</strong>
        </p>
        <ul>
          <li>
            <strong>Account data:</strong> full name, email address, role, and optional phone number.
            Passwords are handled and hashed by Supabase Auth; TutorConnect does not store them in its
            application database.
          </li>
          <li>
            <strong>Student or tutor signup data:</strong> education level for students, or a short
            teaching summary and selected subjects for tutors.
          </li>
          <li>
            <strong>Technical data:</strong> authentication session data and limited security logs
            needed to protect the service.
          </li>
        </ul>
        <p>
          <strong>Planned for later phases:</strong>
        </p>
        <ul>
          <li>Learning preferences, school name, and saved tutors.</li>
          <li>
            Tutor biography, photo, qualifications, experience, teaching modes, rates, availability,
            and service areas.
          </li>
          <li>Certificate files, verification review notes, and verification status.</li>
          <li>Booking requests, messages, reviews, and uploaded learning materials.</li>
        </ul>
        <p>
          We do not intentionally collect payment card details because TutorConnect does not process
          payments in the current scope. Do not send card numbers or identity documents through
          unmonitored channels.
        </p>
      </>
    ),
  },
  {
    id: 'why',
    title: 'Why we use it',
    body: (
      <>
        <ul>
          <li>To create and secure accounts and keep sessions persistent.</li>
          <li>As later phases launch, to publish tutor profiles and let students search, compare, and book.</li>
          <li>As later phases launch, to review qualifications and protect the verification process.</li>
          <li>As later phases launch, to deliver messages, manage schedules, and keep accurate booking records.</li>
          <li>To moderate reviews, respond to abuse or safety reports, and enforce platform rules.</li>
          <li>To diagnose failures, prevent fraud, and protect the service.</li>
        </ul>
        <p>
          We do not sell personal data. We do not use verification documents for advertising. Any
          future analytics will be limited, documented, and configured to avoid unnecessary
          personal data.
        </p>
      </>
    ),
  },
  {
    id: 'visibility',
    title: 'What is public and what stays private',
    body: (
      <>
        <p>
          Tutor profiles are not public yet. When they launch, they are designed to be publicly
          readable so students can compare before registering. Public fields will include name,
          photo, biography, subjects, levels, teaching modes, rates, availability, service areas, and
          verification status.
        </p>
        <p>Account data and these fields stay private today:</p>
        <ul>
          <li>Email addresses and phone numbers.</li>
          <li>Certificates, identity documents, and verification review notes.</li>
          <li>Exact home or session addresses.</li>
          <li>Private messages, booking details, and materials shared in a session.</li>
          <li>Account security settings and internal moderation records.</li>
        </ul>
        <p>
          Service areas describe general locations. Exact in-person locations are arranged privately
          between participants and are not published on a profile.
        </p>
      </>
    ),
  },
  {
    id: 'storage-and-security',
    title: 'Storage, security, and service providers',
    body: (
      <>
        <p>
          The application is designed around Supabase for authentication, PostgreSQL, file storage,
          and realtime features, and Cloudflare for web hosting. The current development build uses
          Supabase Auth and PostgreSQL when the project is configured; file storage, realtime
          features, and production hosting arrive as later phases ship.
        </p>
        <ul>
          <li>Database access is protected by row-level security and least-privilege policies.</li>
          <li>Certificate files live in private storage, not public buckets.</li>
          <li>Traffic is encrypted in transit using the providers’ TLS endpoints.</li>
          <li>Administrative access is restricted to explicitly assigned roles.</li>
        </ul>
        <p>
          No system is perfectly secure. Providers’ data regions, subprocessors, and contractual
          details will be documented before launch.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies and local storage',
    body: (
      <>
        <p>
          TutorConnect uses essential browser storage for authentication sessions and interface
          preferences. The current build sets no advertising cookies and runs no third-party
          analytics.
        </p>
        <p>
          If non-essential analytics or embedded media are added, they will be documented and, where
          required, presented with a consent choice before activation.
        </p>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'Retention and deletion',
    body: (
      <>
        <p>
          Account, booking, and moderation records will be retained only as long as needed for the
          service, safety, dispute resolution, and legal obligations. Specific retention periods are
          still being defined.
        </p>
        <p>
          Account deletion is not available in the product yet. Before public launch, a deletion
          process will explain what is removed, what must be retained (for example, records tied to
          abuse investigations or legal requirements), and how long the process takes.
        </p>
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your choices and rights',
    body: (
      <>
        <p>
          Depending on your jurisdiction, you may have rights to access, correct, export, or delete
          your personal information, or to object to certain processing. A monitored privacy contact
          is not published yet and will be added before public launch.
        </p>
        <p>
          Account settings are still being built. Verification documents, when they exist, will
          require a support process to replace or remove safely.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Children and young learners',
    body: (
      <>
        <p>
          TutorConnect is intended to support learners of different ages, but the minimum account
          age and guardian-consent model are not finalized. The current build is a development
          preview; do not create an account for a minor until those rules are published.
        </p>
        <p>
          We do not knowingly collect account data from anyone below the eventual minimum. If such
          data is discovered, it will be removed through the support process once a monitored
          channel exists.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes and contact',
    body: (
      <>
        <p>
          This policy will be updated as features launch. Material changes will be announced in the
          product before they take effect.
        </p>
        <p>
          A formal privacy contact and operating-entity details must replace this notice before
          public launch. Until then, see the <Link to="/contact">contact page</Link> for what can be
          answered today; no email address is monitored.
        </p>
      </>
    ),
  },
]

export function PrivacyPage() {
  useDocumentMeta({
    title: 'Privacy Policy',
    description:
      'How TutorConnect intends to collect, use, store, and protect personal data, including public tutor profile fields, private verification documents, and account settings.',
  })

  return (
    <LegalDocument
      eyebrow="Privacy policy"
      title={
        <>
          Your data.{' '}
          <span className="block text-gradient">Clear boundaries.</span>
        </>
      }
      description="What TutorConnect collects, what becomes public, what stays private, and when a reviewed policy with a working privacy contact will replace this summary."
      status="Current status: development preview. A reviewed policy and monitored privacy contact are still required before public launch."
      sections={sections}
      footer={
        <>
          <p>
            Read the <Link to="/terms">Terms & Conditions</Link> for marketplace rules, or the{' '}
            <Link to="/contact">contact page</Link> for the current support status.
          </p>
          <p className="mt-3 text-xs">
            Last updated: Phase 2 development preview · The account system is implemented; the
            reviewed policy is still pending.
          </p>
        </>
      }
    />
  )
}

export default PrivacyPage
