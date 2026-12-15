import { useMutation } from '@tanstack/react-query'
import { Flag, Loader2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { toMessage } from '@/lib/supabase/data'
import { createContentReport } from '@/services/safety'
import type { ReportTargetType } from '@/types/admin'

type ReportDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetType: ReportTargetType
  targetId: string
  targetLabel: string
}

const targetTypeLabels: Record<ReportTargetType, string> = {
  user: 'account',
  profile: 'tutor profile',
  review: 'review',
  booking: 'booking',
  message: 'message',
}

export function ReportDialog({
  open,
  onOpenChange,
  targetType,
  targetId,
  targetLabel,
}: ReportDialogProps) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: async () => {
      const trimmed = reason.trim()
      if (trimmed.length < 5 || trimmed.length > 120) {
        throw new Error('Use a reason between 5 and 120 characters.')
      }
      if (details.length > 2000) {
        throw new Error('Details cannot exceed 2,000 characters.')
      }
      await createContentReport({ targetType, targetId, reason: trimmed, details })
    },
    onSuccess: () => {
      toast.success('Report submitted privately. An administrator will review it.')
      setReason('')
      setDetails('')
      setError(null)
      onOpenChange(false)
    },
    onError: (submitError) => {
      const message = toMessage(submitError, 'Could not submit the report.')
      setError(message)
    },
  })

  function close() {
    if (mutation.isPending) return
    setReason('')
    setDetails('')
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this {targetTypeLabels[targetType]}</DialogTitle>
          <DialogDescription>
            Reports are private and sent to administrators. Reporting {targetLabel} does not notify
            them. False or abusive reports may affect your account.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <FormField
            label="Reason"
            htmlFor="report-reason"
            error={error ?? undefined}
            hint="Example: misleading qualifications, harassment, or unsafe contact request."
            required
          >
            <Input
              id="report-reason"
              value={reason}
              maxLength={120}
              onChange={(event) => {
                setReason(event.target.value)
                setError(null)
              }}
              placeholder="What is wrong?"
            />
          </FormField>
          <FormField label="What happened?" htmlFor="report-details" optional>
            <Textarea
              id="report-details"
              rows={4}
              maxLength={2000}
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              placeholder="Add only the details an administrator needs. Do not include passwords or private documents."
            />
          </FormField>
          <p className="text-[10px] text-muted-foreground">{details.length} / 2,000 characters</p>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-brand-lavender-soft/50 p-3 text-[11px] leading-relaxed text-brand-ink/75">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden="true" />
          Your identity is visible only to administrators handling the report.
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={close} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Flag aria-hidden="true" />
            )}
            Submit report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
