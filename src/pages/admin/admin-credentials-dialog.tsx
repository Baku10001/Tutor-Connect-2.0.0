import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeCheck, ExternalLink, FileText, Loader2, ShieldCheck, X } from 'lucide-react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, SkeletonCards } from '@/components/common/data-states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatDate, toMessage } from '@/lib/supabase/data'
import {
  createCertificateUrl,
  fetchTutorCredentials,
  setCertificateVerification,
} from '@/services/admin'
import type { AdminTutorVerification } from '@/types/admin'

type AdminCredentialsDialogProps = {
  tutor: AdminTutorVerification | null
  onOpenChange: (open: boolean) => void
}

export function AdminCredentialsDialog({ tutor, onOpenChange }: AdminCredentialsDialogProps) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['admin-credentials', tutor?.tutor_id],
    queryFn: () => fetchTutorCredentials(tutor!.tutor_id),
    enabled: Boolean(tutor),
  })

  const verifyMutation = useMutation({
    mutationFn: ({ certificateId, verified }: { certificateId: string; verified: boolean }) =>
      setCertificateVerification(certificateId, verified),
    onSuccess: (verified) => {
      toast.success(verified ? 'Certificate marked verified.' : 'Certificate verification removed.')
      void queryClient.invalidateQueries({ queryKey: ['admin-credentials', tutor?.tutor_id] })
      void queryClient.invalidateQueries({ queryKey: ['admin-verifications'] })
    },
    onError: (error) => toast.error(toMessage(error, 'Could not update the certificate.')),
  })

  async function openCertificate(path: string) {
    try {
      const url = await createCertificateUrl(path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the certificate file.'))
    }
  }

  const qualifications = query.data?.qualifications ?? []
  const certificates = query.data?.certificates ?? []

  return (
    <Dialog open={Boolean(tutor)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Credentials · {tutor?.full_name}</DialogTitle>
          <DialogDescription>
            Review the self-reported qualifications and open each private certificate before marking
            it verified. Verification is audited and visible on the public profile.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
          {query.isLoading ? (
            <SkeletonCards count={2} />
          ) : query.isError ? (
            <ErrorPanel
              message={toMessage(query.error, 'Credentials could not be loaded.')}
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : (
            <>
              <section>
                <h3 className="font-display text-sm font-extrabold text-brand-ink">Qualifications</h3>
                {qualifications.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    This tutor has not added a qualification yet.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {qualifications.map((qualification) => (
                      <li
                        key={qualification.id}
                        className="rounded-xl border border-border/70 bg-brand-paper/40 p-3"
                      >
                        <p className="text-xs font-bold text-brand-ink">
                          {qualification.qualification}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {qualification.institution}
                          {qualification.field_of_study
                            ? ` · ${qualification.field_of_study}`
                            : ''}
                          {qualification.end_year ? ` · ${qualification.end_year}` : ''}
                        </p>
                        {qualification.description ? (
                          <p className="mt-1 text-[11px] leading-relaxed text-brand-ink/75">
                            {qualification.description}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h3 className="font-display text-sm font-extrabold text-brand-ink">Certificates</h3>
                {certificates.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="No certificates uploaded"
                    description="The tutor can still be verified from a credible qualification, but never claim a certificate you have not seen."
                    className="mt-2"
                  />
                ) : (
                  <ul className="mt-2 space-y-2">
                    {certificates.map((certificate) => (
                      <li
                        key={certificate.id}
                        className="rounded-xl border border-border/70 bg-white p-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs font-bold text-brand-ink">{certificate.title}</p>
                              <Badge variant={certificate.is_verified ? 'success' : 'secondary'}>
                                {certificate.is_verified ? 'Verified' : 'Not verified'}
                              </Badge>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {certificate.issuer || 'Issuer not provided'}
                              {certificate.issued_at
                                ? ` · issued ${formatDate(certificate.issued_at)}`
                                : ''}
                              {' · '}
                              {certificate.file_name}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-wrap gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => void openCertificate(certificate.storage_path)}
                            >
                              <ExternalLink aria-hidden="true" />
                              Open file
                            </Button>
                            <Button
                              type="button"
                              variant={certificate.is_verified ? 'ghost' : 'default'}
                              size="sm"
                              disabled={verifyMutation.isPending}
                              onClick={() =>
                                verifyMutation.mutate({
                                  certificateId: certificate.id,
                                  verified: !certificate.is_verified,
                                })
                              }
                            >
                              {verifyMutation.isPending ? (
                                <Loader2
                                  className="animate-spin motion-reduce:animate-none"
                                  aria-hidden="true"
                                />
                              ) : certificate.is_verified ? (
                                <X aria-hidden="true" />
                              ) : (
                                <BadgeCheck aria-hidden="true" />
                              )}
                              {certificate.is_verified ? 'Remove verification' : 'Mark verified'}
                            </Button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-brand-lavender-soft/50 p-3 text-[11px] leading-relaxed text-brand-ink/75">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand-violet" aria-hidden="true" />
          Certificate files are private. Opening one creates a short-lived signed link for this
          administrator only.
        </div>
      </DialogContent>
    </Dialog>
  )
}
