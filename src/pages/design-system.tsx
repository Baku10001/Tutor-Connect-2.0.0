import { ArrowRight, Check, Layers3, Sparkles } from 'lucide-react'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
import { Reveal } from '@/components/common/motion'
import { SectionHeading } from '@/components/common/section-heading'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDocumentMeta } from '@/hooks/use-document-meta'

const brandTokens = [
  { name: 'Deep purple', token: '--brand-purple', className: 'bg-brand-purple', hex: '#4c1d95' },
  { name: 'Violet', token: '--brand-violet', className: 'bg-brand-violet', hex: '#6d28d9' },
  { name: 'Lavender', token: '--brand-lavender', className: 'bg-brand-lavender', hex: '#c4b5fd' },
  {
    name: 'Lavender soft',
    token: '--brand-lavender-soft',
    className: 'bg-brand-lavender-soft',
    hex: '#f4efff',
  },
  { name: 'Cyan', token: '--brand-cyan', className: 'bg-brand-cyan', hex: '#06b6d4' },
  { name: 'Electric blue', token: '--brand-blue', className: 'bg-brand-blue', hex: '#2563eb' },
  { name: 'Navy', token: '--brand-navy', className: 'bg-brand-navy', hex: '#120b2e' },
  { name: 'Ink', token: '--brand-ink', className: 'bg-brand-ink', hex: '#211b33' },
]

const typeScale = [
  { label: 'Display XL', className: 'text-5xl font-extrabold tracking-[-0.05em]', sample: 'Learn without limits.' },
  { label: 'Display L', className: 'text-4xl font-extrabold tracking-[-0.04em]', sample: 'A clearer way to tutor.' },
  { label: 'Heading M', className: 'text-2xl font-bold tracking-[-0.03em]', sample: 'Two ways to learn.' },
  { label: 'Body', className: 'text-base font-normal', sample: 'A tutoring marketplace for online and in-person learning.' },
  { label: 'Small', className: 'text-sm font-normal text-muted-foreground', sample: 'Supporting detail and helper copy.' },
  { label: 'Eyebrow', className: 'text-[11px] font-bold tracking-[0.22em] uppercase text-brand-violet', sample: 'How it works' },
]

const buttonRows = [
  { variant: 'default', label: 'Primary' },
  { variant: 'gradient', label: 'Gradient' },
  { variant: 'secondary', label: 'Secondary' },
  { variant: 'outline', label: 'Outline' },
  { variant: 'ghost', label: 'Ghost' },
  { variant: 'dark', label: 'Dark' },
] as const

export function DesignSystemPage() {
  useDocumentMeta({
    title: 'Design System',
    description:
      'The TutorConnect design system: brand tokens, typography, buttons, form controls, cards, and component states.',
    noIndex: true,
  })

  return (
    <>
      <PageIntro
        eyebrow="Design foundation"
        title={
          <>
            The TutorConnect{' '}
            <span className="block text-gradient">design system.</span>
          </>
        }
        description="A working reference for the visual language: deep purple and lavender anchors, electric cyan accents, display typography, generous radii, and accessible interaction states."
      />

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="01 · Foundations"
            title="Brand palette"
            description="Tokens are defined once and consumed through Tailwind v4 theme variables. Marketing pages can be expressive; functional pages use the same tokens with calmer density."
          />

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {brandTokens.map(({ name, token, className, hex }) => (
              <div
                key={token}
                className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-soft"
              >
                <div className={`h-24 ${className}`} />
                <div className="p-4">
                  <p className="text-sm font-bold text-brand-ink">{name}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">{token}</p>
                  <p className="font-mono text-[11px] text-muted-foreground uppercase">{hex}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-border/80 bg-white p-5 shadow-soft">
              <p className="text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
                Radii
              </p>
              <div className="mt-4 flex items-end gap-3">
                {['rounded-md', 'rounded-xl', 'rounded-2xl', 'rounded-[2rem]'].map((radius) => (
                  <div key={radius} className="text-center">
                    <div className={`size-12 border border-brand-violet/20 bg-secondary ${radius}`} />
                    <p className="mt-2 font-mono text-[9px] text-muted-foreground">{radius}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-white p-5 shadow-soft">
              <p className="text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
                Elevation
              </p>
              <div className="mt-4 flex gap-4">
                {['shadow-soft', 'shadow-lift', 'shadow-glow'].map((shadow) => (
                  <div key={shadow} className="text-center">
                    <div className={`size-12 rounded-xl bg-white ${shadow}`} />
                    <p className="mt-2 font-mono text-[9px] text-muted-foreground">
                      {shadow.replace('shadow-', '')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-brand-navy p-5 text-white shadow-soft">
              <p className="text-[11px] font-bold tracking-[0.18em] text-brand-lavender uppercase">
                Gradients
              </p>
              <div className="mt-4 space-y-3">
                <div className="flex h-9 items-center justify-center rounded-lg bg-brand-gradient text-[10px] font-bold">
                  Brand gradient
                </div>
                <div className="flex h-9 items-center justify-center rounded-lg bg-brand-gradient-soft text-[10px] font-bold text-brand-ink">
                  Soft gradient
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-y border-border/60 bg-brand-lavender-soft/60 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="02 · Typography"
            title="Display for expression. Inter for clarity."
            description="Plus Jakarta Sans carries headlines and interface labels. Inter carries body copy, forms, and long-form reading."
          />

          <div className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-white shadow-soft">
            {typeScale.map(({ label, className, sample }) => (
              <div
                key={label}
                className="grid gap-2 border-b border-border/60 px-5 py-5 last:border-0 sm:grid-cols-[10rem_1fr] sm:items-baseline sm:gap-6 sm:px-7"
              >
                <p className="font-mono text-[10px] text-muted-foreground uppercase">{label}</p>
                <p className={`font-display ${className}`}>{sample}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="03 · Components"
            title="Interaction states, not just static styles."
            description="Every control below is a real component used by the app. Disabled and invalid states are shown alongside the default state."
          />

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
              <p className="font-display text-sm font-bold text-brand-ink">Buttons</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Hover lift is disabled when reduced motion is requested.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {buttonRows.map(({ variant, label }) => (
                  <Button key={variant} variant={variant}>
                    {label}
                  </Button>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Button size="sm">Small</Button>
                <Button>Default</Button>
                <Button size="lg">
                  Large
                  <ArrowRight aria-hidden="true" />
                </Button>
                <Button disabled>Disabled</Button>
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
              <p className="font-display text-sm font-bold text-brand-ink">Badges</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Status is communicated with text and icon, never colour alone.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Badge>Verified</Badge>
                <Badge variant="secondary">New</Badge>
                <Badge variant="outline">Draft</Badge>
                <Badge variant="cyan">
                  <Sparkles aria-hidden="true" />
                  Online
                </Badge>
                <Badge variant="success">
                  <Check aria-hidden="true" />
                  Approved
                </Badge>
                <Badge variant="warning">Review pending</Badge>
                <Badge variant="destructive">Rejected</Badge>
                <Badge variant="inverse" className="bg-brand-navy">
                  Base system
                </Badge>
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
              <p className="font-display text-sm font-bold text-brand-ink">Form controls</p>
              <div className="mt-5 space-y-4">
                <div className="space-y-2">
                  <label htmlFor="demo-email" className="text-xs font-semibold text-brand-ink">
                    Email
                  </label>
                  <Input id="demo-email" placeholder="you@example.com" />
                  <p className="text-[11px] text-muted-foreground">Default helper text.</p>
                </div>
                <div className="space-y-2">
                  <label htmlFor="demo-disabled" className="text-xs font-semibold text-brand-ink">
                    Disabled
                  </label>
                  <Input id="demo-disabled" placeholder="Not available yet" disabled />
                </div>
                <div className="space-y-2">
                  <label htmlFor="demo-invalid" className="text-xs font-semibold text-brand-ink">
                    Invalid
                  </label>
                  <Input id="demo-invalid" aria-invalid defaultValue="not-an-email" />
                  <p className="text-[11px] text-destructive">Enter a valid email address.</p>
                </div>
                <Textarea placeholder="Longer message" aria-label="Longer message" />
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
              <p className="font-display text-sm font-bold text-brand-ink">Card anatomy</p>
              <Card className="mt-5">
                <CardHeader>
                  <CardTitle>Card title</CardTitle>
                  <CardDescription>
                    A description that explains the purpose of this preview without inventing
                    product data.
                  </CardDescription>
                  <CardAction>
                    <Badge variant="secondary">
                      <Layers3 aria-hidden="true" />
                      UI
                    </Badge>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <Separator />
                  <p className="pt-4 text-xs leading-relaxed text-muted-foreground">
                    Cards use the soft elevation token, a 1rem radius, and a subtle border. Larger
                    marketing panels may use the 2rem radius.
                  </p>
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm">
                    Secondary action
                  </Button>
                </CardFooter>
              </Card>
            </div>

            <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
              <p className="font-display text-sm font-bold text-brand-ink">Tabs</p>
              <Tabs defaultValue="student" className="mt-5">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="student">Students</TabsTrigger>
                  <TabsTrigger value="tutor">Tutors</TabsTrigger>
                </TabsList>
                <TabsContent value="student">
                  <p className="rounded-xl bg-brand-paper p-4 text-xs leading-relaxed text-muted-foreground">
                    Student content panel. Tabs are keyboard navigable and announce the selected
                    state.
                  </p>
                </TabsContent>
                <TabsContent value="tutor">
                  <p className="rounded-xl bg-brand-paper p-4 text-xs leading-relaxed text-muted-foreground">
                    Tutor content panel. Tab labels should be short and concrete.
                  </p>
                </TabsContent>
              </Tabs>
            </div>

            <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-soft">
              <p className="font-display text-sm font-bold text-brand-ink">Accordion</p>
              <Accordion type="single" collapsible className="mt-3">
                <AccordionItem value="one">
                  <AccordionTrigger>How is colour contrast handled?</AccordionTrigger>
                  <AccordionContent>
                    Text tokens are paired with background tokens. Body text on paper uses the ink
                    token, while white text on navy uses an opacity that still meets contrast
                    targets. Never use colour alone to communicate status.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="two">
                  <AccordionTrigger>What about reduced motion?</AccordionTrigger>
                  <AccordionContent>
                    Motion components check the user preference and remove transforms, floats, and
                    page transitions. CSS animations are reduced to near-zero duration.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/60 bg-secondary/40 py-16 sm:py-20">
        <Container>
          <Reveal>
            <div className="grid gap-8 rounded-[2rem] border border-border/80 bg-white p-7 shadow-soft sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] text-brand-violet uppercase">
                  Usage rules
                </p>
                <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.03em] text-brand-ink sm:text-3xl">
                  Expressive where it counts. Calm where it matters.
                </h2>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {[
                  'No fabricated ratings, tutors, or testimonials.',
                  'One primary action per section or form.',
                  'Body text never below 14px on mobile.',
                  'Touch targets at least 44px where practical.',
                  'Focus rings remain visible on every control.',
                  'Motion is optional and never blocks access.',
                ].map((rule) => (
                  <li key={rule} className="flex items-start gap-2.5 text-xs text-brand-ink/75">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-secondary text-brand-violet">
                      <Check className="size-2.5" aria-hidden="true" />
                    </span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  )
}

export default DesignSystemPage
