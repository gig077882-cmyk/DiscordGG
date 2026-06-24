import { useState } from 'react'
import { SmilePlus, Reply, Pencil, Trash2, MoreHorizontal, Paperclip } from 'lucide-react'
import { API_URL } from '@/lib/api'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { Message } from '@/data/mock'

interface MessageListProps {
  messages: Message[]
  currentUserId?: string
  onEditMessage?: (id: string, content: string) => void
  onDeleteMessage?: (id: string) => void
}

export function MessageList({ messages, currentUserId, onEditMessage, onDeleteMessage }: MessageListProps) {
  return (
    <ScrollArea className="flex-1">
      <div className="flex min-h-full flex-col px-4 py-4">
        {messages.map((message, index) => {
          const prev = messages[index - 1]
          const isGrouped = prev && prev.author.id === message.author.id
          return (
            <MessageItem
              key={message.id}
              message={message}
              grouped={isGrouped}
              currentUserId={currentUserId}
              onEditMessage={onEditMessage}
              onDeleteMessage={onDeleteMessage}
            />
          )
        })}
      </div>
    </ScrollArea>
  )
}

function MessageItem({
  message,
  grouped,
  currentUserId,
  onEditMessage,
  onDeleteMessage,
}: {
  message: Message
  grouped: boolean
  currentUserId?: string
  onEditMessage?: (id: string, content: string) => void
  onDeleteMessage?: (id: string) => void
}) {
  const [hovered, setHovered] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(message.content)
  const isOwn = message.author.id === currentUserId

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = editText.trim()
    if (trimmed && trimmed !== message.content) {
      onEditMessage?.(message.id, trimmed)
    }
    setEditing(false)
  }

  return (
    <div
      className="group relative flex gap-4 px-2 py-[2px] hover:bg-bg-modifier-hover/30"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex w-10 shrink-0 justify-center">
        {!grouped && (
          <Avatar className="mt-0.5 h-10 w-10">
            <AvatarImage src={resolveUrl(message.author.avatar)} alt={message.author.name} />
            <AvatarFallback className="bg-brand text-sm text-white">
              {message.author.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col pb-[2px]">
        {!grouped && (
          <div className="flex items-baseline gap-1.5">
            <span className="cursor-pointer text-base font-medium text-brand hover:underline">
              {message.author.displayName ?? message.author.name}
            </span>
            {message.author.bot && (
              <span className="rounded bg-status-online px-1 py-0.5 text-[10px] font-bold uppercase leading-none text-white">BOT</span>
            )}
            <time className="text-xs text-text-muted">{message.timestamp}</time>
          </div>
        )}
        {editing ? (
          <form onSubmit={handleEditSubmit} className="mt-1">
            <input
              type="text"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onBlur={handleEditSubmit}
              autoFocus
              className="h-8 w-full rounded bg-bg-tertiary px-2 text-base text-text-normal outline-none focus:ring-2 focus:ring-brand"
            />
          </form>
        ) : (
          <p className="whitespace-pre-wrap text-base leading-[1.375] text-text-normal">
            {message.content}
            {message.edited && <span className="ml-1 text-xs text-text-muted">(edited)</span>}
          </p>
        )}
        {message.attachment && (
          <div className="mt-2 max-w-sm">
            {isImage(message.attachment) ? (
              <a href={resolveUrl(message.attachment)} target="_blank" rel="noreferrer">
                <img
                  src={resolveUrl(message.attachment)}
                  alt="Attachment"
                  className="max-h-64 rounded-lg object-contain"
                />
              </a>
            ) : (
              <a
                href={resolveUrl(message.attachment)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg bg-bg-floating p-3 text-sm text-text-link hover:underline"
              >
                <Paperclip className="h-4 w-4" />
                Download attachment
              </a>
            )}
          </div>
        )}
      </div>

      <div
        className={cn(
          'absolute right-4 top-0 flex -translate-y-1/2 items-center gap-0.5 rounded bg-bg-floating p-0.5 shadow-md transition-opacity',
          hovered ? 'opacity-100' : 'opacity-0'
        )}
      >
        <MessageAction icon={SmilePlus} label="Add Reaction" />
        <MessageAction icon={Reply} label="Reply" />
        {isOwn && !editing && (
          <MessageAction icon={Pencil} label="Edit" onClick={() => setEditing(true)} />
        )}
        {isOwn && (
          <MessageAction icon={Trash2} label="Delete" destructive onClick={() => onDeleteMessage?.(message.id)} />
        )}
        <MessageAction icon={MoreHorizontal} label="More" />
      </div>
    </div>
  )
}

function isImage(url: string) {
  return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url)
}

function resolveUrl(url: string) {
  return url.startsWith('http') ? url : `${API_URL}${url}`
}

function MessageAction({
  icon: Icon,
  label,
  destructive,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  destructive?: boolean
  onClick?: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded text-interactive-normal hover:bg-bg-modifier-hover hover:text-interactive-hover',
            destructive && 'hover:text-danger'
          )}
        >
          <Icon className="h-4 w-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="border-none bg-bg-floating text-text-normal">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
