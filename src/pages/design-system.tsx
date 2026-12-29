import { ArrowRight, Check, Layers3 } from 'lucide-react'

import { Container } from '@/components/common/container'
import { PageIntro } from '@/components/common/page-intro'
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
  {
    name: 'Navy',
    token: '--brand-navy',
    className: 'bg-brand-navy',
    hex: '#112657',
    role: 'Logo cap and tau structure, dark panels, footer',
  },
  {
    name: 'Ink',
    token: '--brand-ink',
    className: 'bg-brand-ink',
    hex: '#112657',
    role: 'Headings and primary text',
  },
  {
    name: 'Aqua',
    token: '--brand-aqua',
    className: 'bg-brand-aqua',
    hex: '#007bab',
    role: 'Ribbon accent, primary CTAs, active states, focus rings',
  },
  {
    name: 'Ocean',
    token: '--brand-ocean',
    className: 'bg-brand-ocean',
    hex: '#0076a3',
    role: 'Accessible accent text and icons on light surfaces',
  },
  {
    name: 'Deep',
    token: '--brand-deep',
    className: 'bg-brand-deep',
    hex: '#005e7d',
    role: 'Accent hover and pressed states',
  },
  {
    name: 'Mist',
    token: '--brand-mist',
    className: 'bg-brand-mist',
    hex: '#b9daea',
    role: 'Ribbon tint on dark surfaces',
  },
  {
    name: 'Sky',
    token: '--brand-sky',
    className: 'bg-brand-sky',
    hex: '#e9f4f9',
    role: 'Quiet selected and informational surfaces',
  },
  {
    name: 'Paper',
    token: '--brand-paper',
    className: 'bg-brand-paper',
    hex: '#f5f8fa',
    role: 'Low-noise page background',
  },
  {
    name: 'Border',
    token: '--border',
    className: 'bg-border',
    hex: '#d4dee5',
    role: 'Neutral slate borders and dividers',
  },
]

const typeScale = [
  { label: 'Display', className: 'text-5xl font-bold tracking-[-0.045em]', sample: 'Learn without limits.', family: 'font-display' },
  { label: 'Heading', className: 'text-3xl font-bold tracking-[-0.035em]', sample: 'Two ways to learn.', family: 'font-display' },
  { label: 'Subheading', className: 'text-lg font-semibold tracking-[-0.02em]', sample: 'Teaching services', family: 'font-display' },
  { label: 'Body', className: 'text-base font-normal', sample: 'A tutoring marketplace for online and in-person learning.', family: 'font-sans' },
  { label: 'Small', className: 'text-sm font-normal text-muted-foreground', sample: 'Supporting detail and helper copy.', family: 'font-sans' },
  { label: 'Label', className: 'text-sm font-semibold text-brand-ocean', sample: 'How it works', family: 'font-sans' },
]

const buttonRows = [
  { variant: 'default', label: 'Primary' },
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
            <span className="block">design system.</span>
          </>
        }
        description="A working reference for the visual language: deep navy structure and a cyan ribbon accent from the logo, clean slate surfaces, Source Sans 3 body text, Bricolage Grotesque headings, and quiet depth."
      />

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Foundations"
            title="Brand palette"
            description="Tokens are extracted from the logo and consumed through Tailwind v4 theme variables. Deep navy carries structure; cyan is used only where emphasis is earned."
          />

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {brandTokens.map(({ name, token, className, hex, role }) => (
              <div
                key={token}
                className="overflow-hidden rounded-xl border border-border bg-white"
              >
                <div className={`h-20 ${className}`} />
                <div className="p-4">
                  <p className="text-sm font-semibold text-brand-ink">{name}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{token}</p>
                  <p className="font-mono text-xs text-muted-foreground">{hex}</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{role}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-border bg-white p-5">
              <p className="text-sm font-semibold text-brand-ink">Radii</p>
              <div className="mt-4 flex items-end gap-4">
                {['rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-xl'].map((radius) => (
                  <div key={radius} className="text-center">
                    <div className={`size-12 border border-brand-ocean/20 bg-secondary ${radius}`} />
                    <p className="mt-2 font-mono text-xs text-muted-foreground">{radius}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-white p-5">
              <p className="text-sm font-semibold text-brand-ink">Elevation</p>
              <div className="mt-4 flex gap-4">
                {['shadow-soft', 'shadow-lift', 'shadow-inset'].map((shadow) => (
                  <div key={shadow} className="text-center">
                    <div className={`size-12 rounded-lg border border-border bg-white ${shadow}`} />
                    <p className="mt-2 font-mono text-xs text-muted-foreground">
                      {shadow.replace('shadow-', '')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-brand-navy p-5 text-white">
              <p className="text-sm font-semibold">Dark surfaces</p>
              <p className="mt-2 text-sm leading-relaxed text-white/70">
                Navy panels use white text with mist borders and tints. The cyan ribbon accent stays
                reserved for primary actions, active states, focus rings, and key figures.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-y border-border bg-brand-sky/60 py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Typography"
            title="Bricolage for headings. Source Sans 3 for reading."
            description="Bricolage Grotesque carries display and section headings. Source Sans 3 carries body copy, forms, tables, and long-form reading."
          />

          <div className="mt-8 overflow-hidden rounded-xl border border-border bg-white">
            {typeScale.map(({ label, className, sample, family }) => (
              <div
                key={label}
                className="grid gap-2 border-b border-border px-5 py-5 last:border-0 sm:grid-cols-[10rem_1fr] sm:items-baseline sm:gap-6 sm:px-7"
              >
                <p className="font-mono text-xs text-muted-foreground">{label}</p>
                <p className={`${family} ${className}`}>{sample}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Components"
            title="Interaction states, not just static styles."
            description="Every control below is a real component used by the app. Disabled and invalid states are shown alongside the default state."
          />

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-white p-6">
              <p className="font-display text-base font-semibold text-brand-ink">Buttons</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Buttons use colour changes on hover, not lift or scale effects.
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

            <div className="rounded-xl border border-border bg-white p-6">
              <p className="font-display text-base font-semibold text-brand-ink">Badges</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Status is communicated with text and icon, never colour alone.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Badge>Verified</Badge>
                <Badge variant="secondary">New</Badge>
                <Badge variant="outline">Draft</Badge>
                <Badge variant="cyan">Online</Badge>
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

            <div className="rounded-xl border border-border bg-white p-6">
              <p className="font-display text-base font-semibold text-brand-ink">Form controls</p>
              <div className="mt-5 space-y-4">
                <div className="space-y-2">
                  <label htmlFor="demo-email" className="text-sm font-semibold text-brand-ink">
                    Email
                  </label>
                  <Input id="demo-email" placeholder="you@example.com" />
                  <p className="text-xs text-muted-foreground">Default helper text.</p>
                </div>
                <div className="space-y-2">
                  <label htmlFor="demo-disabled" className="text-sm font-semibold text-brand-ink">
                    Disabled
                  </label>
                  <Input id="demo-disabled" placeholder="Not available yet" disabled />
                </div>
                <div className="space-y-2">
                  <label htmlFor="demo-invalid" className="text-sm font-semibold text-brand-ink">
                    Invalid
                  </label>
                  <Input id="demo-invalid" aria-invalid defaultValue="not-an-email" />
                  <p className="text-xs text-destructive">Enter a valid email address.</p>
                </div>
                <Textarea placeholder="Longer message" aria-label="Longer message" />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-white p-6">
              <p className="font-display text-base font-semibold text-brand-ink">Card anatomy</p>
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
                  <p className="pt-4 text-sm leading-relaxed text-muted-foreground">
                    Cards use the soft elevation token, a 0.875rem radius, and a subtle border.
                    Marketing panels use the same radius instead of oversized pill shapes.
                  </p>
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm">
                    Secondary action
                  </Button>
                </CardFooter>
              </Card>
            </div>

            <div className="rounded-xl border border-border bg-white p-6">
              <p className="font-display text-base font-semibold text-brand-ink">Tabs</p>
              <Tabs defaultValue="student" className="mt-5">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="student">Students</TabsTrigger>
                  <TabsTrigger value="tutor">Tutors</TabsTrigger>
                </TabsList>
                <TabsContent value="student">
                  <p className="rounded-lg bg-brand-paper p-4 text-sm leading-relaxed text-muted-foreground">
                    Student content panel. Tabs are keyboard navigable and announce the selected
                    state.
                  </p>
                </TabsContent>
                <TabsContent value="tutor">
                  <p className="rounded-lg bg-brand-paper p-4 text-sm leading-relaxed text-muted-foreground">
                    Tutor content panel. Tab labels should be short and concrete.
                  </p>
                </TabsContent>
              </Tabs>
            </div>

            <div className="rounded-xl border border-border bg-white p-6">
              <p className="font-display text-base font-semibold text-brand-ink">Accordion</p>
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
                    Motion is limited to short state transitions. CSS animations are reduced to
                    near-zero duration when the user requests reduced motion.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-border bg-secondary/40 py-16 sm:py-20">
        <Container>
          <div className="grid gap-8 rounded-xl border border-border bg-white p-7 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
            <div>
              <p className="text-sm font-semibold text-brand-ocean">Usage rules</p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-brand-ink sm:text-3xl">
                Practical where it counts. Calm where it matters.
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
                <li key={rule} className="flex items-start gap-2.5 text-sm text-brand-ink/80">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand-ocean" aria-hidden="true" />
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>
    </>
  )
}

export default DesignSystemPage
