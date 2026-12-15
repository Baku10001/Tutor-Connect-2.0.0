import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Bell,
  FileText,
  Flag,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Paperclip,
  Search,
  Send,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Avatar } from '@/components/common/avatar'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorPanel, LoadingPanel } from '@/components/common/data-states'
import { PageHeading } from '@/components/common/page-heading'
import { ReportDialog } from '@/components/safety/report-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { formatDateTime, formatFileSize, toMessage } from '@/lib/supabase/data'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { fetchBooking } from '@/services/bookings'
import {
  createAttachmentUrl,
  fetchConversations,
  fetchMessages,
  getOrCreateConversation,
  markConversationRead,
  sendAttachmentMessage,
  sendTextMessage,
  uploadMessageAttachment,
} from '@/services/messaging'
import type { Message } from '@/types/messaging'

const allowedAttachmentTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]
const maxAttachmentBytes = 10 * 1024 * 1024

export function MessagesPage() {
  const { user, role } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const selectedId = searchParams.get('conversation') ?? ''
  const [draft, setDraft] = useState('')
  const [starting, setStarting] = useState(false)
  const [sendingAttachment, setSendingAttachment] = useState(false)
  const [filter, setFilter] = useState('')
  const [reportTarget, setReportTarget] = useState<Message | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useDocumentMeta({
    title: 'Messages',
    description: 'Private, real-time TutorConnect conversations between students and tutors.',
    noIndex: true,
  })

  const conversationsQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: fetchConversations,
    enabled: isSupabaseConfigured && Boolean(user),
  })

  const messagesQuery = useQuery({
    queryKey: ['messages', selectedId],
    queryFn: () => fetchMessages(selectedId),
    enabled: isSupabaseConfigured && Boolean(selectedId),
  })

  const conversations = useMemo(
    () => (conversationsQuery.data ?? []).filter((conversation) =>
      conversation.counterpart_name.toLowerCase().includes(filter.trim().toLowerCase()),
    ),
    [conversationsQuery.data, filter],
  )
  const selected = (conversationsQuery.data ?? []).find(
    (conversation) => conversation.conversation_id === selectedId,
  )

  const invalidateMessages = () => {
    void queryClient.invalidateQueries({ queryKey: ['conversations'] })
    void queryClient.invalidateQueries({ queryKey: ['messages', selectedId] })
    void queryClient.invalidateQueries({ queryKey: ['unread-messages'] })
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !user || !selectedId) return
    const supabase = getSupabaseClient()
    const channel = supabase
      .channel(`messages:${selectedId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedId}`,
        },
        () => invalidateMessages(),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'conversations' },
        () => void queryClient.invalidateQueries({ queryKey: ['conversations'] }),
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, user?.id])

  useEffect(() => {
    if (!selectedId || !messagesQuery.data) return
    const timer = window.setTimeout(() => {
      void markConversationRead(selectedId)
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ['conversations'] })
          void queryClient.invalidateQueries({ queryKey: ['unread-messages'] })
        })
        .catch(() => undefined)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [messagesQuery.data, selectedId, queryClient])

  useEffect(() => {
    const node = scrollRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messagesQuery.data])

  useEffect(() => {
    const withId = searchParams.get('with')
    const bookingId = searchParams.get('booking')
    if (!isSupabaseConfigured || !user) return

    if (role === 'tutor' && bookingId && conversationsQuery.data) {
      const existing = conversationsQuery.data.find(
        (conversation) => conversation.booking_id === bookingId,
      )
      if (existing && existing.conversation_id !== selectedId) {
        setSearchParams({ conversation: existing.conversation_id }, { replace: true })
      }
      return
    }

    if (role !== 'student' || (!withId && !bookingId) || starting) return
    setStarting(true)
    void (async () => {
      try {
        let tutorId = withId
        if (!tutorId && bookingId) {
          const booking = await fetchBooking(bookingId)
          if (!booking) throw new Error('That booking could not be found.')
          tutorId = booking.tutor_id
        }
        if (!tutorId) throw new Error('Choose a tutor first.')
        const conversationId = await getOrCreateConversation(tutorId, bookingId)
        setSearchParams({ conversation: conversationId }, { replace: true })
      } catch (error) {
        toast.error(toMessage(error, 'Could not start the conversation.'))
      } finally {
        setStarting(false)
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, searchParams, user?.id, conversationsQuery.data])

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!selectedId || !user) throw new Error('Choose a conversation first.')
      await sendTextMessage(selectedId, user.id, content)
    },
    onSuccess: () => {
      setDraft('')
      invalidateMessages()
    },
    onError: (error) => toast.error(toMessage(error, 'Could not send the message.')),
  })

  async function handleAttachment(file: File | undefined) {
    if (!file || !selectedId || !user) return
    if (!allowedAttachmentTypes.includes(file.type)) {
      toast.error('Choose an image, PDF, DOCX, or PPTX file.')
      return
    }
    if (file.size > maxAttachmentBytes) {
      toast.error('Attachments must be 10 MB or smaller.')
      return
    }
    setSendingAttachment(true)
    try {
      const path = await uploadMessageAttachment(selectedId, file)
      await sendAttachmentMessage(selectedId, user.id, file, path)
      toast.success('Attachment sent.')
      invalidateMessages()
    } catch (error) {
      toast.error(toMessage(error, 'Could not send the attachment.'))
    } finally {
      setSendingAttachment(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function openAttachment(message: Message) {
    if (!message.attachment_path) return
    try {
      const url = await createAttachmentUrl(message.attachment_path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(toMessage(error, 'Could not open the attachment.'))
    }
  }

  function submitMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = draft.trim()
    if (!content) return
    sendMutation.mutate(content)
  }

  if (!isSupabaseConfigured || !user) {
    return (
      <div className="space-y-6">
        <PageHeading
          eyebrow="Messages"
          title="Private student–tutor conversations"
          description="Real-time messaging is built on Supabase and protected by row-level security."
        />
        <EmptyState
          icon={MessageSquare}
          title="Messaging needs the backend"
          description="Conversations are stored privately and only participants can read them. Link the Supabase project and sign in to use real messaging."
          action={
            <Button asChild variant="outline">
              <Link to="/find-tutors">Browse tutors</Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Messages"
        title="Conversations"
        description="Only you and the other participant can read these messages. New messages arrive live and unread counts update everywhere."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/notifications">
              <Bell aria-hidden="true" />
              Notifications
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside
          className={cn(
            'rounded-[1.75rem] border border-border/80 bg-white p-3 shadow-soft',
            selectedId ? 'hidden lg:block' : 'block',
          )}
        >
          <label htmlFor="conversation-filter" className="sr-only">
            Search conversations
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="conversation-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Search people"
              className="h-9 pl-9 text-xs"
            />
          </div>

          <div className="mt-2">
            {conversationsQuery.isLoading ? (
              <p className="p-4 text-center text-xs text-muted-foreground">Loading conversations…</p>
            ) : conversationsQuery.isError ? (
              <p className="p-3 text-xs text-red-800">
                {toMessage(conversationsQuery.error, 'Conversations could not be loaded.')}
              </p>
            ) : conversations.length === 0 ? (
              <div className="p-5 text-center">
                <MessageSquare className="mx-auto size-5 text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-2 font-display text-sm font-bold text-brand-ink">No conversations yet</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {role === 'student'
                    ? 'Open a tutor profile and use “Message tutor” after an accepted booking.'
                    : 'Students start conversations from an accepted booking. Replies appear here.'}
                </p>
                {role === 'student' ? (
                  <Button asChild size="sm" variant="outline" className="mt-3">
                    <Link to="/find-tutors">Find a tutor</Link>
                  </Button>
                ) : null}
              </div>
            ) : (
              <ul className="max-h-[28rem] space-y-1 overflow-y-auto lg:max-h-[calc(100svh-19rem)]">
                {conversations.map((conversation) => (
                  <li key={conversation.conversation_id}>
                    <button
                      type="button"
                      onClick={() =>
                        setSearchParams({ conversation: conversation.conversation_id })
                      }
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left transition-colors',
                        conversation.conversation_id === selectedId
                          ? 'bg-brand-lavender-soft/70'
                          : 'hover:bg-secondary',
                      )}
                    >
                      <Avatar
                        src={conversation.counterpart_avatar_url}
                        name={conversation.counterpart_name}
                        size="md"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-bold text-brand-ink">
                            {conversation.counterpart_name}
                          </span>
                          {conversation.unread_count > 0 ? (
                            <Badge variant="cyan" className="px-1.5 py-0 text-[9px]">
                              {conversation.unread_count}
                            </Badge>
                          ) : null}
                        </span>
                        <span className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                          {conversation.last_message_preview || 'No messages yet'}
                        </span>
                        {conversation.last_message_at ? (
                          <span className="mt-0.5 block text-[9px] text-muted-foreground/70">
                            {formatDateTime(conversation.last_message_at)}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <section
          className={cn(
            'flex min-h-[32rem] flex-col rounded-[1.75rem] border border-border/80 bg-white shadow-soft',
            selectedId ? 'flex' : 'hidden lg:flex',
          )}
        >
          {!selectedId ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="size-8 text-muted-foreground/40" aria-hidden="true" />
              <p className="mt-3 font-display text-lg font-extrabold text-brand-ink">
                Choose a conversation
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Messages are private to the participants. Select a person on the left to read and
                reply.
              </p>
            </div>
          ) : (
            <>
              <header className="flex items-center gap-2.5 border-b border-border/70 p-3 sm:p-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setSearchParams({})}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft aria-hidden="true" />
                </Button>
                <Avatar
                  src={selected?.counterpart_avatar_url ?? null}
                  name={selected?.counterpart_name ?? 'Conversation'}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-extrabold text-brand-ink">
                    {selected?.counterpart_name ?? 'Conversation'}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Private conversation · {role === 'tutor' ? 'student' : 'tutor'}
                  </p>
                </div>
                {selected?.booking_id ? (
                  <Badge variant="secondary" className="ml-auto hidden sm:inline-flex">
                    Booking linked
                  </Badge>
                ) : null}
              </header>

              <div
                ref={scrollRef}
                className="flex-1 space-y-3 overflow-y-auto bg-brand-paper/40 p-3 sm:p-4"
                aria-live="polite"
              >
                {messagesQuery.isLoading ? (
                  <LoadingPanel className="border-none bg-transparent" label="Loading messages…" />
                ) : messagesQuery.isError ? (
                  <ErrorPanel
                    message={toMessage(messagesQuery.error, 'Messages could not be loaded.')}
                    onRetry={() => void messagesQuery.refetch()}
                    retrying={messagesQuery.isFetching}
                  />
                ) : (messagesQuery.data ?? []).length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <MessageSquare className="size-6 text-muted-foreground/40" aria-hidden="true" />
                    <p className="mt-2 text-xs text-muted-foreground">
                      No messages yet. Send a clear, relevant first message.
                    </p>
                  </div>
                ) : (
                  (messagesQuery.data ?? []).map((message) => {
                    const own = message.sender_id === user.id
                    return (
                      <div
                        key={message.id}
                        className={cn('flex', own ? 'justify-end' : 'justify-start')}
                      >
                        <div
                          className={cn(
                            'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm sm:max-w-[75%]',
                            own
                              ? 'rounded-br-md bg-brand-navy text-white'
                              : 'rounded-bl-md border border-border/70 bg-white text-brand-ink',
                          )}
                        >
                          {message.content ? (
                            <p className="whitespace-pre-line break-words">{message.content}</p>
                          ) : null}
                          {message.attachment_path ? (
                            <button
                              type="button"
                              onClick={() => void openAttachment(message)}
                              className={cn(
                                'mt-1.5 flex items-center gap-2 rounded-xl border p-2 text-left text-xs transition-colors',
                                own
                                  ? 'border-white/20 bg-white/10 hover:bg-white/15'
                                  : 'border-border bg-brand-paper/70 hover:border-brand-lavender',
                              )}
                            >
                              {message.message_type === 'image' ? (
                                <ImageIcon className="size-4 shrink-0" aria-hidden="true" />
                              ) : (
                                <FileText className="size-4 shrink-0" aria-hidden="true" />
                              )}
                              <span className="min-w-0">
                                <span className="block truncate font-semibold">
                                  {message.attachment_name ?? 'Attachment'}
                                </span>
                                <span className={cn('text-[9px]', own ? 'text-white/60' : 'text-muted-foreground')}>
                                  {formatFileSize(message.attachment_size_bytes ?? 0)}
                                </span>
                              </span>
                            </button>
                          ) : null}
                          <p
                            className={cn(
                              'mt-1 flex items-center gap-1.5 text-[9px]',
                              own ? 'text-white/55' : 'text-muted-foreground/70',
                            )}
                          >
                            {formatDateTime(message.created_at)}
                            {own ? (message.read_at ? ' · Read' : ' · Sent') : ''}
                            {!own ? (
                              <button
                                type="button"
                                onClick={() => setReportTarget(message)}
                                className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                                aria-label="Report this message"
                              >
                                <Flag className="size-2.5" aria-hidden="true" />
                                Report
                              </button>
                            ) : null}
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <form onSubmit={submitMessage} className="border-t border-border/70 p-3">
                <div className="flex items-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sendingAttachment}
                    aria-label="Attach a file"
                  >
                    {sendingAttachment ? (
                      <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    ) : (
                      <Paperclip aria-hidden="true" />
                    )}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="sr-only"
                    accept="image/jpeg,image/png,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    aria-label="Attach a file to the conversation"
                    onChange={(event) => void handleAttachment(event.target.files?.[0])}
                  />
                  <label htmlFor="message-draft" className="sr-only">
                    Message
                  </label>
                  <textarea
                    id="message-draft"
                    rows={1}
                    value={draft}
                    maxLength={4000}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        if (draft.trim() && !sendMutation.isPending) sendMutation.mutate(draft.trim())
                      }
                    }}
                    placeholder="Write a message…"
                    className="max-h-28 min-h-10 flex-1 resize-y rounded-xl border border-input bg-white px-3 py-2 text-sm shadow-sm focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="gradient"
                    size="icon"
                    disabled={!draft.trim() || sendMutation.isPending}
                    aria-label="Send message"
                  >
                    {sendMutation.isPending ? (
                      <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    ) : (
                      <Send aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <p className="mt-1.5 text-[9px] text-muted-foreground">
                  Keep personal addresses, payment details, and identification out of chat. Attach a
                  file up to 10 MB.
                </p>
              </form>
            </>
          )}
        </section>
      </div>

      <ReportDialog
        open={Boolean(reportTarget)}
        onOpenChange={(open) => {
          if (!open) setReportTarget(null)
        }}
        targetType="message"
        targetId={reportTarget?.id ?? ''}
        targetLabel={selected?.counterpart_name ?? 'this message'}
      />
    </div>
  )
}

export default MessagesPage
