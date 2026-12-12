import { useDocumentMeta } from '@/hooks/use-document-meta'
import { BecomeTutorCta } from '@/components/marketing/become-tutor-cta'
import { Benefits } from '@/components/marketing/benefits'
import { FeaturedTutors } from '@/components/marketing/featured-tutors'
import { Hero } from '@/components/marketing/hero'
import { HowItWorksSection } from '@/components/marketing/how-it-works-section'
import { TeachingMethods } from '@/components/marketing/teaching-methods'
import { Testimonials } from '@/components/marketing/testimonials'

export function HomePage() {
  useDocumentMeta({
    title: 'TutorConnect',
    description:
      'Find verified tutors for online or in-person learning. Compare qualifications, choose your format, and book the way you learn best.',
  })

  return (
    <>
      <Hero />
      <TeachingMethods />
      <HowItWorksSection />
      <FeaturedTutors />
      <Benefits />
      <BecomeTutorCta />
      <Testimonials />
    </>
  )
}

export default HomePage
