import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'

type SubmitButtonProps = {
  pending: boolean
  pendingLabel: string
  disabled?: boolean
  icon?: ReactNode
  children: ReactNode
}

export function SubmitButton({
  pending,
  pendingLabel,
  disabled,
  icon,
  children,
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      variant="gradient"
      size="lg"
      className="w-full"
      disabled={disabled || pending}
      aria-busy={pending}
    >
      {pending ? (
        <Loader2 className="motion-reduce:animate-none animate-spin" aria-hidden="true" />
      ) : (
        icon
      )}
      {pending ? pendingLabel : children}
    </Button>
  )
}
