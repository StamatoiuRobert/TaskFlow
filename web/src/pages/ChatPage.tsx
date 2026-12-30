import type React from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { RotateCw, SendHorizontal, UserX } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarTrigger } from '@/components/ui/sidebar'
import UserAvatar from '@/components/common/UserAvatar'
import { useAppLayout } from '@/hooks/useAppLayout'
import { MESSAGE_PAGE_SIZE, getMessages, markRead, sendMessage } from '@/api/chatApis'
import { ApiError, errorMessage } from '@/api/client'
import { onChatEvent, sendTyping } from '@/lib/chatConnection'
import { cn } from '@/lib/utils'
import type { MessageResponse } from '@/types/chat'

const MAX_LENGTH = 2000          // same as the backend
const SHOW_COUNTER_FROM = 1800   // the character counter appears near the limit
const TYPING_EVERY_MS = 2000     // tell them "typing…" at most this often
const NEAR_EDGE_PX = 80          // "at the bottom" / "at the top" within this distance

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const fullFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' })
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

function dayLabel(date: Date) {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return dayFormat.format(date)
}

// key={userId}: switching chats mounts a fresh conversation
export default function ChatPage() {
  const userId = Number(useParams().userId)
  return <Conversation key={userId} userId={userId} />
}

function Conversation({ userId }: { userId: number }) {
  const { chat } = useAppLayout()
  const { myId } = chat
  const navigate = useNavigate()
  const friend = chat.friends.find(f => f.userId === userId)

  const [messages, setMessages] = useState<MessageResponse[] | null>(null)
  const [hasOlder, setHasOlder] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [notFriends, setNotFriends] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const [text, setText] = useState('')
  const [sendError, setSendError] = useState<string | null>(null)
  const lastTypingSent = useRef(0)

  const scroller = useRef<HTMLDivElement>(null)
  const atBottom = useRef(true)                     // follow new messages only if you're at the bottom
  const keepFromBottom = useRef<number | null>(null)   // after loading older ones: keep the view where it was

  // Your messages count as read while this chat is open and visible
  const readNow = () => {
    markRead(userId).catch(() => {})
    chat.clearUnread(userId)
  }

  useEffect(() => {
    chat.setActiveChat(userId)
    return () => chat.setActiveChat(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chat changes every render; setActiveChat only writes a ref
  }, [userId])

  // The latest page; again after reconnecting, as messages may have been missed meanwhile
  useEffect(() => {
    let cancelled = false
    getMessages(userId)
      .then(page => {
        if (cancelled) return
        atBottom.current = true
        setMessages(page)
        setHasOlder(page.length === MESSAGE_PAGE_SIZE)
        setLoadError(null)
        setNotFriends(false)   // e.g. friends again after being removed
        readNow()
      })
      .catch(err => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) setNotFriends(true)
        else setLoadError(errorMessage(err))
      })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- readNow only calls the API and the sidebar
  }, [userId, attempt])

  // Live: new messages in this conversation, "Seen", catching up after a reconnect, reading on return
  useEffect(() => {
    const inThisChat = (m: MessageResponse) =>
      (m.senderId === userId && m.recipientId === myId) || (m.senderId === myId && m.recipientId === userId)
    const offs = [
      onChatEvent('message', m => {
        if (!inThisChat(m)) return
        setMessages(ms => (ms && !ms.some(x => x.id === m.id) ? [...ms, m] : ms))
        if (m.senderId === userId && document.visibilityState === 'visible') readNow()
      }),
      onChatEvent('read', ({ readerId, readAt }) => {
        if (readerId !== userId) return
        setMessages(ms => ms && ms.map(m => (m.senderId === myId && !m.readAt ? { ...m, readAt } : m)))
      }),
      onChatEvent('reconnected', () => setAttempt(a => a + 1)),
      // Removed (or added back) as a friend: the server says whether this chat is still open to you
      onChatEvent('friendsChanged', () => setAttempt(a => a + 1)),
    ]
    const onVisible = () => { if (document.visibilityState === 'visible') readNow() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      offs.forEach(off => off())
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- readNow only calls the API and the sidebar
  }, [userId, myId])

  // Scroll: keep the place after loading older messages; otherwise follow new ones from the bottom
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    if (keepFromBottom.current !== null) {
      el.scrollTop = el.scrollHeight - keepFromBottom.current
      keepFromBottom.current = null
    } else if (atBottom.current) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages])

  const loadOlder = () => {
    if (!messages?.length || !hasOlder || loadingOlder) return
    setLoadingOlder(true)
    getMessages(userId, messages[0].id)
      .then(page => {
        const el = scroller.current
        if (el) keepFromBottom.current = el.scrollHeight - el.scrollTop
        setMessages(ms => [...page.filter(p => !ms?.some(m => m.id === p.id)), ...(ms ?? [])])
        setHasOlder(page.length === MESSAGE_PAGE_SIZE)
      })
      .catch(() => {})   // scrolling up again retries
      .finally(() => setLoadingOlder(false))
  }

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_EDGE_PX
    if (el.scrollTop < NEAR_EDGE_PX) loadOlder()
  }

  const send = () => {
    const body = text.trim()
    if (!body) return
    setText('')
    setSendError(null)
    atBottom.current = true   // your own message: jump to it
    sendMessage(userId, body)
      .then(m => setMessages(ms => (ms && !ms.some(x => x.id === m.id) ? [...ms, m] : ms)))
      .catch(err => {
        setText(t => t || body)   // put it back, unless you've started typing something else
        if (err instanceof ApiError && err.status === 404) setNotFriends(true)
        else setSendError(errorMessage(err))
      })
  }

  const onType = (value: string) => {
    setText(value)
    const now = Date.now()
    if (value.trim() && now - lastTypingSent.current > TYPING_EVERY_MS) {
      lastTypingSent.current = now
      sendTyping(userId)
    }
  }

  // Not friends (never were, or removed while the chat is open): the server answers 404.
  // Not taken from the sidebar list, which can lag a moment behind (e.g. right after accepting).
  const gone = notFriends
  const typing = chat.typing.includes(userId)
  const name = friend?.fullName ?? ''

  // "Seen" goes under your last message, once they've read it
  const lastMine = messages ? messages.findLastIndex(m => m.senderId === myId) : -1

  return (
    <div className="flex h-svh flex-col">
      <header className="flex items-center gap-3 border-b px-6 py-3">
        <SidebarTrigger className="-ml-2" />
        {friend ? (
          <>
            <UserAvatar name={name} avatarUrl={friend.avatarUrl} />
            {/* "typing…" hangs under the name without taking space, so the name stays centred on the
                avatar and nothing moves when it appears */}
            <div className="relative min-w-0 leading-tight">
              <span className="block truncate font-semibold">{name}</span>
              <span className="absolute top-full left-0 text-xs whitespace-nowrap text-primary" aria-live="polite">
                {typing ? 'typing…' : ''}
              </span>
            </div>
          </>
        ) : !gone && (
          <>
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-5 w-40" />
          </>
        )}
      </header>

      {gone ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <UserX className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">You're not friends with this person.</p>
          <Button variant="outline" onPress={() => navigate('/')}>Go home</Button>
        </div>
      ) : loadError ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-destructive">Couldn't load the chat: {loadError}</p>
          <Button variant="outline" onPress={() => { setLoadError(null); setAttempt(a => a + 1) }}>
            <RotateCw /> Retry
          </Button>
        </div>
      ) : (
        <>
          <div
            ref={scroller}
            onScroll={onScroll}
            role="log"
            aria-label={`Chat with ${name}`}
            className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-4 sm:px-6"
          >
            {!messages && (
              <div className="mt-auto flex flex-col gap-2">
                <Skeleton className="h-9 w-48 rounded-2xl" />
                <Skeleton className="ml-auto h-9 w-56 rounded-2xl" />
                <Skeleton className="h-9 w-40 rounded-2xl" />
              </div>
            )}

            {messages && messages.length === 0 && (
              <p className="m-auto text-sm text-muted-foreground">No messages yet. Say hi!</p>
            )}

            {messages && messages.length > 0 && (
              <div className="mt-auto" aria-hidden>
                {loadingOlder && <p className="py-2 text-center text-xs text-muted-foreground">Loading older messages…</p>}
                {!hasOlder && <p className="py-2 text-center text-xs text-muted-foreground">This is the start of your chat with {name}.</p>}
              </div>
            )}

            {messages?.map((m, i) => {
              const mine = m.senderId === myId
              const date = new Date(m.createdAt)
              const prev = messages[i - 1]
              const newDay = !prev || new Date(prev.createdAt).toDateString() !== date.toDateString()
              // Consecutive messages from the same person sit closer together
              const sameAuthor = prev && !newDay && prev.senderId === m.senderId
              return (
                <div key={m.id} className={cn('flex flex-col', !sameAuthor && 'mt-2')}>
                  {newDay && (
                    <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="h-px flex-1 bg-border" />
                      {dayLabel(date)}
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  )}
                  <div className={cn('group flex items-end gap-2', mine ? 'flex-row-reverse' : 'flex-row')}>
                    <p
                      title={fullFormat.format(date)}
                      className={cn(
                        'max-w-[min(75%,36rem)] rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap',
                        mine ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md bg-muted',
                      )}
                    >
                      {m.text}
                    </p>
                    <span className="shrink-0 text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      {timeFormat.format(date)}
                    </span>
                  </div>
                  {i === lastMine && m.readAt && (
                    <span className="mt-0.5 self-end text-[11px] text-muted-foreground" title={fullFormat.format(new Date(m.readAt))}>
                      Seen
                    </span>
                  )}
                </div>
              )
            })}
          </div>

          <form
            onSubmit={e => { e.preventDefault(); send() }}
            className="border-t px-4 py-3 sm:px-6"
          >
            {sendError && <p className="mb-2 text-xs text-destructive">Couldn't send: {sendError}</p>}
            <div className="flex items-end gap-2">
              <textarea
                value={text}
                onChange={e => onType(e.target.value)}
                onKeyDown={e => {
                  // Enter sends, Shift+Enter is a new line (not while an IME is composing)
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send()
                  }
                }}
                placeholder={name ? `Message ${name}` : 'Message'}
                aria-label="Message"
                maxLength={MAX_LENGTH}
                rows={1}
                disabled={!messages}
                autoFocus
                className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
              />
              <Button type="submit" size="icon-lg" isDisabled={!text.trim() || !messages} aria-label="Send">
                <SendHorizontal />
              </Button>
            </div>
            {text.length >= SHOW_COUNTER_FROM && (
              <p className={cn('mt-1 text-right text-xs', text.length >= MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground')}>
                {text.length}/{MAX_LENGTH}
              </p>
            )}
          </form>
        </>
      )}
    </div>
  )
}
