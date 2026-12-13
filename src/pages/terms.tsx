import { Link } from 'react-router-dom'

import { LegalDocument, type LegalSection } from '@/components/legal/legal-document'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const sections: LegalSection[] = [
  {
    id: 'what-tutorconnect-is',
    title: 'What TutorConnect is',
    body: (
      <>
        <p>
          TutorConnect is a marketplace that helps students discover tutors and request tutoring
          sessions. Tutors are independent providers, not employees or agents of TutorConnect.
        </p>
        <p>
          The marketplace is being built in phases. Account registration is implemented; tutor
          profiles, search, booking, messaging, and dashboards are still in development.
        </p>
        <p>
          We do not currently deliver tutoring ourselves, supervise sessions, or guarantee a
          particular learning outcome. Verification confirms that a tutor submitted information for
          review; it is not a warranty of teaching quality or suitability for a specific student.
        </p>
      </>
    ),
  },
  {
    id: 'accounts',
    title: 'Accounts and eligibility',
    body: (
      <>
        <p>
          Browsing public pages does not require an account. Registration is implemented for
          students and tutors. Booking, messaging, reviews, and tutor tools will require the relevant
          features to launch.
        </p>
        <ul>
          <li>You must provide accurate account and profile information.</li>
          <li>You are responsible for keeping your login credentials secure.</li>
          <li>You must not impersonate another person or create accounts to evade enforcement.</li>
          <li>
            The minimum age and guardian-consent rules are not finalized. This build is a development
            preview; do not register if you are below the age required to enter a binding agreement
            where you live, or without a parent or guardian’s permission.
          </li>
        </ul>
        <p>
          Account suspension or removal may follow serious or repeated violations, fraud, safety
          risks, or legal requirements.
        </p>
      </>
    ),
  },
  {
    id: 'tutor-verification',
    title: 'Tutor profiles and verification',
    body: (
      <>
        <p>
          Tutor accounts can be created now. Public tutor profiles and the verification review are
          not live yet. When they launch, tutors must submit a complete profile and supporting
          qualifications, and profiles will be reviewed manually before they can appear in public
          search.
        </p>
        <ul>
          <li>Verification documents are stored privately and are not shown on public profiles.</li>
          <li>Public profiles may show that verification was completed and when it was reviewed.</li>
          <li>Providing false, forged, or misleading credentials is grounds for removal.</li>
          <li>
            Verification may be re-reviewed or withdrawn if information changes or a credible concern
            is raised.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'bookings-and-payments',
    title: 'Bookings, pricing, and payments',
    body: (
      <>
        <p>
          Bookings and payments are not live yet. When bookings launch, tutors will set their own
          online and in-person rates. The price shown at request time will be calculated from the
          tutor’s current configured rate and preserved on the booking.
        </p>
        <ul>
          <li>
            A booking request is not confirmed until the tutor accepts it. Tutors may decline or
            propose a reschedule.
          </li>
          <li>
            The database prevents overlapping active bookings for the same student or tutor, but
            technical safeguards do not replace direct communication.
          </li>
          <li>
            TutorConnect does not process payments in the current product scope. Students and tutors
            settle directly and are responsible for their own taxes and receipts.
          </li>
          <li>
            Cancellation, lateness, no-show, and refund expectations are agreed between participants
            and will be reflected in a published booking policy before launch.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: (
      <>
        <p>You must not use TutorConnect to:</p>
        <ul>
          <li>Harass, threaten, discriminate against, or exploit another person.</li>
          <li>Post unlawful, abusive, sexually explicit, or deliberately misleading content.</li>
          <li>Commit fraud, impersonate a tutor or student, or misrepresent qualifications.</li>
          <li>Scrape, overload, probe, or attempt to bypass access controls or rate limits.</li>
          <li>Upload malware or content you do not have the right to share.</li>
          <li>Move a booking off-platform to avoid verification or safety requirements.</li>
        </ul>
        <p>
          Reports of abuse will be reviewed through a private moderation process once that workflow
          is live. Emergency safety concerns should be directed to local emergency services.
        </p>
      </>
    ),
  },
  {
    id: 'content',
    title: 'Your content',
    body: (
      <>
        <p>
          You keep ownership of the content you submit, such as profile text, messages, materials,
          and reviews. You grant TutorConnect a limited licence to host, display, and process that
          content to operate the marketplace.
        </p>
        <p>
          Certificates and verification documents are treated as private data and are visible only
          to authorised reviewers and the owning account. Do not upload other people’s documents
          without permission.
        </p>
        <p>
          Public reviews must reflect a genuine completed session. TutorConnect may hide content
          that is abusive, spam, or unrelated, but does not remove honest negative feedback merely
          because it is negative.
        </p>
      </>
    ),
  },
  {
    id: 'availability-and-liability',
    title: 'Availability and liability',
    body: (
      <>
        <p>
          TutorConnect is under active development. Features may change, pause, or be removed. The
          service is provided on an “as available” basis, and no uptime or outcome guarantee is made
          during the foundation and beta phases.
        </p>
        <p>
          To the extent permitted by applicable law, TutorConnect is not liable for disputes between
          students and tutors, sessions that do not take place, or losses arising from reliance on
          profile information. Nothing in these terms excludes rights that cannot lawfully be
          excluded.
        </p>
        <p>
          A formal liability, dispute-resolution, and governing-law section will be prepared with
          qualified legal review before public launch.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: (
      <>
        <p>
          These terms will evolve as the product moves from foundation to launch. Material changes
          will be announced in the product before they take effect. Continuing to use the service
          after a change means you accept the updated terms.
        </p>
        <p>
          If any provision is found unenforceable, the remaining provisions continue to apply.
        </p>
      </>
    ),
  },
]

export function TermsPage() {
  useDocumentMeta({
    title: 'Terms & Conditions',
    description:
      'The current plain-language terms for TutorConnect: accounts, tutor verification, bookings, payments, acceptable use, and liability during the pre-launch phase.',
  })

  return (
    <LegalDocument
      eyebrow="Terms & conditions"
      title={
        <>
          The rules of the{' '}
          <span className="block text-gradient">learning marketplace.</span>
        </>
      }
      description="A plain-language summary of how TutorConnect is intended to work, what each participant is responsible for, and what is still being finalized before launch."
      status="Current status: project-stage summary. Formal legal review is pending."
      sections={sections}
      footer={
        <>
          <p>
            Questions about these terms? The support channel is not published yet. Until it is,
            review the <Link to="/how-it-works">How It Works</Link> page and the{' '}
            <Link to="/contact">contact status</Link>. Do not send identity documents by email.
          </p>
          <p className="mt-3 text-xs">
            Last updated: Phase 2 development preview · The account system is implemented; formal
            legal review is still pending. This is not a substitute for legal advice.
          </p>
        </>
      }
    />
  )
}

export default TermsPage
