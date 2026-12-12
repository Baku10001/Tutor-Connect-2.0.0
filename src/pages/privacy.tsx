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
          This policy explains how TutorConnect intends to handle personal information across the
          public site and the account, tutoring, and verification features that are being built.
        </p>
        <p>
          The public foundation does not yet collect account data. When registration opens, this
          policy will be replaced with a reviewed version that names the operating entity, data
          locations, retention periods, and a working privacy contact.
        </p>
      </>
    ),
  },
  {
    id: 'data-we-collect',
    title: 'Information we collect',
    body: (
      <>
        <ul>
          <li>
            <strong>Account data:</strong> name, email address, password hash, role, and optional
            phone number.
          </li>
          <li>
            <strong>Student profile:</strong> education level, learning preferences, and saved
            tutors.
          </li>
          <li>
            <strong>Tutor profile:</strong> biography, photo, qualifications, teaching experience,
            subjects, levels, modes, rates, availability, and service areas.
          </li>
          <li>
            <strong>Verification data:</strong> certificate files, review notes, and verification
            status.
          </li>
          <li>
            <strong>Activity data:</strong> booking requests, status history, messages, reviews, and
            materials you upload.
          </li>
          <li>
            <strong>Technical data:</strong> authentication session data, security logs, and
            limited device information needed to protect the service.
          </li>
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
          <li>To publish tutor profiles and let students search, compare, and book.</li>
          <li>To review qualifications and protect the verification process.</li>
          <li>To deliver messages, manage schedules, and keep accurate booking records.</li>
          <li>To moderate reviews and respond to abuse or safety reports.</li>
          <li>To diagnose failures, prevent fraud, and enforce platform rules.</li>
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
          Tutor profiles are designed to be publicly readable so students can compare before
          registering. Public fields include name, photo, biography, subjects, levels, teaching
          modes, rates, availability, service areas, and verification status.
        </p>
        <p>Private fields include:</p>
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
          and realtime features, and Cloudflare for web hosting. These providers process data to
          deliver the service.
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
          preferences. The current public foundation sets no advertising cookies and runs no
          third-party analytics.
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
          Account deletion is a planned feature. Before launch, the process will explain what is
          deleted, what must be retained (for example, records tied to abuse investigations or legal
          requirements), and how long the process takes.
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
          your personal information, or to object to certain processing. A working privacy contact
          will be published before registration opens.
        </p>
        <p>
          You can update most profile information directly once account settings exist. Verification
          documents may require a support process to replace or remove safely.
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
          age and guardian-consent model are not finalized. Those rules will be published before any
          account can be created.
        </p>
        <p>
          We do not knowingly collect account data from anyone below the published minimum. If such
          data is discovered, it will be removed through the support process.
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
          A formal privacy contact and operating-entity details will replace this notice before
          registration opens. Until then, see the <Link to="/contact">contact page</Link> for what
          can be answered today.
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
      status="Current status: project-stage summary. Reviewed policy required before registration."
      sections={sections}
      footer={
        <>
          <p>
            Read the <Link to="/terms">Terms & Conditions</Link> for marketplace rules, or the{' '}
            <Link to="/contact">contact page</Link> for the current support status.
          </p>
          <p className="mt-3 text-xs">
            Last updated: Phase 1 foundation · No account data is collected by the public site today.
          </p>
        </>
      }
    />
  )
}

export default PrivacyPage
