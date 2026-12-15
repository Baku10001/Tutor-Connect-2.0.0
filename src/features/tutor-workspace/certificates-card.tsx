import { zodResolver } from '@hookform/resolvers/zod'
import { BadgeCheck, Eye, FileText, Loader2, Upload } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatDate, formatFileSize, toMessage } from '@/lib/supabase/data'
import { certificateSchema, type CertificateValues } from '@/lib/validation/tutor'
import {
  createCertificateUrl,
  deleteCertificate,
  saveCertificate,
  uploadCertificateFile,
} from '@/services/marketplace'
import type { TutorCertificateRecord, TutorWorkspace } from '@/types/marketplace'

type CertificatesCardProps = {
  workspace: TutorWorkspace
  onSaved: () => void
}

const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']
const maxBytes = 10 * 1024 * 1024

export function CertificatesCard({ workspace, onSaved }: CertificatesCardProps) {
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CertificateValues>({
    resolver: zodResolver(certificateSchema),
    defaultValues: { title: '', issuer: '', issued_at: '' },
  })

  function chooseFile(next: File | undefined) {
    setFileError(null)
    if (!next) {
      setFile(null)
      return
    }
    if (!allowedTypes.includes(next.type)) {
      setFileError('Choose a PDF, JPEG, or PNG file.')
      setFile(null)
      return
    }
    if (next.size > maxBytes) {
      setFileError('The certificate must be 10 MB or smaller.')
      setFile(null)
      return
    }
    setFile(next)
  }

  async function onSubmit(values: CertificateValues) {
    if (!file) {
      setFileError('Attach the certificate document.')
      return
    }
    try {
      const path = await uploadCertificateFile(workspace.tutor.user_id, file)
      await saveCertificate(workspace.tutor.user_id, {
        title: values.title,
        issuer: values.issuer || null,
        issued_at: values.issued_at || null,
        storage_path: path,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
      })
      toast.success('Certificate uploaded. Verification is completed by an administrator.')
      reset({ title: '', issuer: '', issued_at: '' })
      setFile(null)
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not upload the certificate.'))
    }
  }

  async function removeCertificate(certificate: TutorCertificateRecord) {
    try {
      await deleteCertificate(workspace.tutor.user_id, certificate)
      toast.success('Certificate removed.')
      onSaved()
    } catch (error) {
      toast.error(toMessage(error, 'Could not remove the certificate.'))
    }
  }

  async function viewCertificate(certificate: TutorCertificateRecord) {
    try {
      const url = await createCertificateUrl(certificate.storage_path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the certificate.'))
    }
  }

  return (
    <section
      aria-labelledby="certificates-heading"
      className="rounded-[1.75rem] border border-border/80 bg-white p-5 shadow-soft sm:p-7"
    >
      <h2 id="certificates-heading" className="font-display text-xl font-extrabold text-brand-ink">
        Certificates and evidence
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Upload teaching certificates, degrees, or police checks. Files are private: only you and
        administrators can open them. Only administrator-verified certificates appear on your public
        profile.
      </p>

      {workspace.certificates.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
          No certificates uploaded yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {workspace.certificates.map((certificate) => (
            <li
              key={certificate.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 p-3.5"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-brand-violet">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-1.5 font-display text-sm font-bold text-brand-ink">
                    {certificate.title}
                    {certificate.is_verified ? (
                      <Badge variant="success" className="px-2 py-0 text-[10px]">
                        <BadgeCheck aria-hidden="true" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="warning" className="px-2 py-0 text-[10px]">
                        Awaiting review
                      </Badge>
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {certificate.issuer || 'Issuer not listed'}
                    {certificate.issued_at ? ` · ${formatDate(certificate.issued_at)}` : ''} ·{' '}
                    {formatFileSize(certificate.size_bytes)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => void viewCertificate(certificate)}>
                  <Eye className="size-3.5" aria-hidden="true" />
                  View
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-red-50 hover:text-destructive"
                    >
                      Remove
                    </Button>
                  }
                  title="Remove this certificate?"
                  description="The private file and its record will be deleted. You can upload it again later."
                  confirmLabel="Remove certificate"
                  destructive
                  onConfirm={() => removeCertificate(certificate)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-5 grid gap-3 rounded-2xl border border-border/70 bg-brand-paper/50 p-4 sm:grid-cols-3"
        noValidate
      >
        <div className="sm:col-span-3">
          <p className="flex items-center gap-1.5 font-display text-sm font-bold text-brand-ink">
            <Upload className="size-4 text-brand-violet" aria-hidden="true" />
            Add a certificate
          </p>
        </div>
        <FormField label="Title" htmlFor="certificate-title" error={errors.title?.message} required className="sm:col-span-2">
          <Input id="certificate-title" placeholder="CELTA certificate" {...register('title')} />
        </FormField>
        <FormField label="Issuer" htmlFor="certificate-issuer" error={errors.issuer?.message} optional>
          <Input id="certificate-issuer" placeholder="Cambridge English" {...register('issuer')} />
        </FormField>
        <FormField label="Issued on" htmlFor="certificate-date" error={errors.issued_at?.message} optional>
          <Input id="certificate-date" type="date" {...register('issued_at')} />
        </FormField>
        <FormField label="Document" htmlFor="certificate-file" error={fileError ?? undefined} hint="PDF, JPEG, or PNG · up to 10 MB" required className="sm:col-span-2">
          <Input
            id="certificate-file"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            aria-invalid={Boolean(fileError)}
            onChange={(event) => chooseFile(event.target.files?.[0])}
          />
        </FormField>
        <div className="sm:col-span-3">
          <Button type="submit" variant="default" size="sm" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Upload aria-hidden="true" />
            )}
            Upload certificate
          </Button>
        </div>
      </form>
    </section>
  )
}
