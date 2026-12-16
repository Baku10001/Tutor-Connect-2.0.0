import type { ConversationSummary, Message } from '@/types/messaging'
import { getSupabaseClient } from '@/lib/supabase/client'
import { safeStorageName, throwIfError } from '@/lib/supabase/data'

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('get_conversation_list')
  throwIfError(error, 'Could not load your conversations.')
  return ((data ?? []) as ConversationSummary[]).map((conversation) => ({
    ...conversation,
    unread_count: Number(conversation.unread_count ?? 0),
  }))
}

export async function fetchUnreadMessageCount() {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('get_unread_message_count')
  throwIfError(error, 'Could not count unread messages.')
  return Number(data ?? 0)
}

export async function getOrCreateConversation(tutorId: string, bookingId?: string | null) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('get_or_create_conversation', {
    p_tutor_id: tutorId,
    p_booking_id: bookingId ?? null,
  })
  throwIfError(error, 'Could not open the conversation.')
  return data as string
}

export async function fetchConversation(conversationId: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('conversations')
    .select('id, student_id, tutor_id, booking_id, last_message_at, last_message_preview')
    .eq('id', conversationId)
    .maybeSingle()
  throwIfError(error, 'Could not load the conversation.')
  return data as
    | {
        id: string
        student_id: string
        tutor_id: string
        booking_id: string | null
        last_message_at: string | null
        last_message_preview: string | null
      }
    | null
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(200)
  throwIfError(error, 'Could not load messages.')
  // Query the newest 200 rows, then restore chronological order for the UI.
  return ((data ?? []) as Message[]).slice().reverse()
}

export async function sendTextMessage(conversationId: string, senderId: string, content: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    sender_id: senderId,
    content: content.trim(),
    message_type: 'text',
  })
  throwIfError(error, 'Could not send the message.')
}

export async function uploadMessageAttachment(conversationId: string, file: File) {
  const supabase = getSupabaseClient()
  const path = `${conversationId}/${crypto.randomUUID()}-${safeStorageName(file.name)}`
  const { error } = await supabase.storage.from('message-attachments').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  throwIfError(error, 'Could not upload the attachment.')
  return path
}

export async function sendAttachmentMessage(
  conversationId: string,
  senderId: string,
  file: File,
  path: string,
  caption?: string,
) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    sender_id: senderId,
    content: caption?.trim() || null,
    message_type: file.type.startsWith('image/') ? 'image' : 'file',
    attachment_path: path,
    attachment_name: file.name,
    attachment_mime: file.type,
    attachment_size_bytes: file.size,
  })
  throwIfError(error, 'Could not send the attachment.')
}

export async function markConversationRead(conversationId: string) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc('mark_conversation_read', {
    p_conversation_id: conversationId,
  })
  throwIfError(error, 'Could not update the read status.')
}

export async function createAttachmentUrl(path: string) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.storage
    .from('message-attachments')
    .createSignedUrl(path, 60 * 60)
  throwIfError(error, 'Could not open the attachment.')
  if (!data) throw new Error('The attachment link could not be created.')
  return data.signedUrl
}

export async function fetchProfileNames(userIds: string[]) {
  if (userIds.length === 0) return new Map<string, string>()
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.from('profiles').select('id, full_name').in('id', userIds)
  throwIfError(error, 'Could not load conversation names.')
  return new Map(((data ?? []) as { id: string; full_name: string }[]).map((row) => [row.id, row.full_name]))
}
