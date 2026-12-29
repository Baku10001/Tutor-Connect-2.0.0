import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Container } from '@/components/common/container'
import { Button } from '@/components/ui/button'
import { useDocumentMeta } from '@/hooks/use-document-meta'

export function NotFoundPage() {
  useDocumentMeta({
    title: 'Page Not Found',
    description: 'The page you are looking for does not exist on TutorConnect.',
    noIndex: true,
  })

  return (
    <section className="py-20 sm:py-28 lg:py-32">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-display text-[clamp(5rem,18vw,10rem)] leading-none font-bold tracking-[-0.06em] text-brand-mist select-none">
            404
          </p>
          <p className="mt-3 text-sm font-semibold text-brand-ocean">Off the learning path</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-[-0.04em] text-brand-ink sm:text-4xl">
            This page does not exist.
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            The link may be outdated, or the page may no longer be available. No imaginary content
            will be served in its place.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild variant="default" size="lg">
              <Link to="/">
                Back to home
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/find-tutors">Browse tutors</Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  )
}

export default NotFoundPage
