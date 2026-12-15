export type MessageType = 'text' | 'image' | 'file' | 'system'

export type ConversationSummary = {
  conversation_id: string
  student_id: string
  tutor_id: string
  counterpart_id: string
  counterpart_name: string
  counterpart_avatar_url: string | null
  booking_id: string | null
  last_message_at: string | null
  last_message_preview: string | null
  unread_count: number
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string
  content: string | null
  message_type: MessageType
  attachment_path: string | null
  attachment_name: string | null
  attachment_mime: string | null
  attachment_size_bytes: number | null
  read_at: string | null
  created_at: string
  edited_at: string | null
  deleted_at: string | null
}
