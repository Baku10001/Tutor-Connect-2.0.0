import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/45 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-soft hover:-translate-y-0.5 hover:bg-primary/92 hover:shadow-lift active:translate-y-0 active:shadow-soft',
        gradient:
          'bg-brand-gradient text-white shadow-glow hover:-translate-y-0.5 hover:brightness-105 hover:shadow-lift active:translate-y-0',
        secondary:
          'bg-secondary text-secondary-foreground shadow-inset hover:-translate-y-0.5 hover:bg-secondary/80 active:translate-y-0',
        outline:
          'border border-border bg-white/70 text-foreground backdrop-blur-sm hover:-translate-y-0.5 hover:border-brand-lavender hover:bg-white active:translate-y-0',
        ghost: 'text-foreground hover:bg-secondary hover:text-secondary-foreground',
        dark: 'bg-brand-navy text-white shadow-soft hover:-translate-y-0.5 hover:bg-brand-navy-soft active:translate-y-0',
        destructive:
          'bg-destructive text-destructive-foreground shadow-soft hover:-translate-y-0.5 hover:bg-destructive/90 focus-visible:ring-destructive/30 active:translate-y-0',
        link: 'h-auto rounded-none p-0 text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-6',
        sm: 'h-9 px-4 text-xs',
        lg: 'h-13 px-7 text-[0.95rem]',
        icon: 'size-11',
        'icon-sm': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

// oxlint-disable-next-line react/only-export-components
export { Button, buttonVariants }
