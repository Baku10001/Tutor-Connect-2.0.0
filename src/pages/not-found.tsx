import { ArrowRight, Compass } from 'lucide-react'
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
    <section className="relative isolate overflow-hidden py-20 sm:py-28 lg:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 left-1/4 size-[28rem] rounded-full bg-brand-lavender/30 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-[24rem] rounded-full bg-brand-cyan/10 blur-3xl" />
        <div className="absolute inset-0 bg-grid-fine opacity-50 mask-fade-b" />
      </div>

      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-display text-[clamp(5rem,18vw,10rem)] leading-none font-extrabold tracking-[-0.08em] text-brand-lavender/60 select-none">
            404
          </p>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-brand-violet shadow-sm backdrop-blur-sm">
            <Compass className="size-3.5" aria-hidden="true" />
            Off the learning path
          </div>
          <h1 className="mt-6 font-display text-3xl font-extrabold tracking-[-0.04em] text-brand-ink sm:text-4xl">
            This page does not exist.
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            The link may be outdated, or the page may belong to a phase that has not been built yet.
            No imaginary content will be served in its place.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild variant="gradient" size="lg">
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
