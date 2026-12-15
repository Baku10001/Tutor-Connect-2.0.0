import { getSupabaseClient } from '@/lib/supabase/client'
import { throwIfError } from '@/lib/supabase/data'
import type { ReportTargetType } from '@/types/admin'

export async function createContentReport(values: {
  targetType: ReportTargetType
  targetId: string
  reason: string
  details: string
}) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('create_report', {
    p_target_type: values.targetType,
    p_target_id: values.targetId,
    p_reason: values.reason.trim(),
    p_details: values.details.trim() || null,
  })
  throwIfError(error, 'Could not submit the report.')
}
