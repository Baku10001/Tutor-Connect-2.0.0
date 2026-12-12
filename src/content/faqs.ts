export type Faq = {
  question: string
  answer: string
}

export const howItWorksFaqs: Faq[] = [
  {
    question: 'Do I need an account to browse tutors?',
    answer:
      'Verified tutor profiles are designed to be publicly readable so you can compare before signing up. Booking a session, messaging a tutor, and saving favourites require an account.',
  },
  {
    question: 'How are tutors verified?',
    answer:
      'A tutor submits their professional profile, qualifications, and certificate files. An administrator reviews the submission before the profile can be published. Certificates are stored privately and are not exposed on the public profile.',
  },
  {
    question: 'Can a tutor offer both online and in-person classes?',
    answer:
      'Yes. Teaching modes are independent. A tutor can enable online only, in-person only, or both, with a separate hourly rate for each mode.',
  },
  {
    question: 'How does booking a session work?',
    answer:
      'You send a request for a subject, level, time, duration, and teaching mode. The tutor accepts or declines. The database prevents overlapping active bookings for both the student and the tutor, and every status change is recorded.',
  },
  {
    question: 'What happens if a tutor declines my request?',
    answer:
      'The request closes without a session, the slot is released, and you can search for another tutor or request a different time. You will see the final status in your booking history.',
  },
  {
    question: 'Does TutorConnect process payments?',
    answer:
      'The current product scope does not include a payment gateway. Prices are displayed and agreed at booking time, and settlement happens directly between the student and the tutor. This decision is recorded in the project decision log and can change only through a formal scope decision.',
  },
  {
    question: 'Can I reschedule a session?',
    answer:
      'Yes. Rescheduling is a request-and-response flow. The other participant must accept the proposed time, and the change is recorded in the booking history. The original slot is released when the new time is accepted.',
  },
]

export const tutorFaqs: Faq[] = [
  {
    question: 'Is it free to join TutorConnect?',
    answer:
      'The project is designed around free-tier infrastructure and does not require a paid tutor subscription. The only requirement is a complete profile and a successful verification review.',
  },
  {
    question: 'What do I need to apply?',
    answer:
      'A profile photo, full name, biography, at least one qualification, at least one certificate file, the subjects and education levels you teach, your teaching modes, rates, and availability. Verification is a manual review.',
  },
  {
    question: 'Can I teach online and in person?',
    answer:
      'Yes. You can enable either mode independently or both together. Each mode has its own hourly rate, duration settings, and availability. In-person settings also cover service areas, travel options, and travel fees.',
  },
  {
    question: 'Do I set my own prices?',
    answer:
      'Yes. Tutors set their own online and in-person hourly rates. The price shown at booking is calculated on the server from your current rate, and the agreed rate is preserved on the booking even if you change your prices later.',
  },
  {
    question: 'How long does verification take?',
    answer:
      'Verification is a manual administrative review. A specific turnaround time will be published once the admin process is live; the platform does not invent service-level promises before then.',
  },
  {
    question: 'Who handles payment?',
    answer:
      'TutorConnect does not process payments in the current scope. Students and tutors agree on the price at booking and settle directly. Any future payment feature would be a separate, security-reviewed phase.',
  },
  {
    question: 'Can I offer group classes?',
    answer:
      'The initial marketplace is built around one-to-one sessions. The data model stores a maximum-students setting for future use, but group booking, group pricing, and attendance rules are not enabled until those rules are defined.',
  },
]
