import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, Phone, Video, MoreVertical, UserPlus, Copy, Check } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { MessageList } from './message-list'
import { Composer } from './composer'
import { api, connectSocket, getSocket, API_URL } from '@/lib/api'
import { useAuth } from '@/context/auth-context'
import { useCall } from '@/context/call-context'
import { useToast } from '@/hooks/use-toast'
import type { Message } from '@/data/mock'

interface DmRoom {
  id: string
  partner_id: string
  username: string
  avatar: string | null
  status: string
}

interface DmChatProps {
  room: DmRoom
  onBack?: () => void
}

interface ApiMessage {
  id: string
  content: string
  createdAt: string
  author: { id: string; username: string; avatar?: string }
}

export function DmChat({ room, onBack }: DmChatProps) {
  const { user } = useAuth()
  const { startCall } = useCall()
  const { toast } = useToast()
  const [messages, setMessages] = useState<Message[]>([])
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [copiedField, setCopiedField] = useState<'username' | 'id' | null>(null)

  const avatarUrl = room.avatar ? (room.avatar.startsWith('http') ? room.avatar : `${API_URL}${room.avatar}`) : undefined

  useEffect(() => {
    api(`/dms/${room.id}/messages`).then((data: ApiMessage[]) => {
      setMessages(
        data.map((m) => ({
          id: m.id,
          content: m.content,
          timestamp: new Date(m.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
          author: {
            id: m.author.id,
            name: m.author.username,
            avatar: m.author.avatar ?? `https://i.pravatar.cc/128?u=${m.author.username}`,
            status: 'online' as const,
          },
        }))
      )
    })
    connectSocket().emit('mark_dm_read', room.id)
  }, [room.id])

  useEffect(() => {
    const socket = getSocket()
    socketRef.current = socket
    socket.emit('join_dm', room.id)

    const onMessage = (msg: ApiMessage) => {
      setMessages((prev) => [
        ...prev,
        {
          id: msg.id,
          content: msg.content,
          timestamp: new Date(msg.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
          author: {
            id: msg.author.id,
            name: msg.author.username,
            avatar: msg.author.avatar ?? `https://i.pravatar.cc/128?u=${msg.author.username}`,
            status: 'online' as const,
          },
        },
      ])
      socket.emit('mark_dm_read', room.id)
    }

    socket.on('new_dm_message', onMessage)
    return () => {
      socket.off('new_dm_message', onMessage)
      socket.emit('leave_dm', room.id)
    }
  }, [room.id])

  const handleSend = (text: string) => {
    socketRef.current?.emit('send_dm', { roomId: room.id, content: text })
  }

  const handleCall = (type: 'voice' | 'video') => {
    startCall({ id: room.partner_id, username: room.username, avatar: avatarUrl }, type)
    toast(`${type === 'video' ? 'Video' : 'Voice'} call started`)
  }

  const copy = (field: 'username' | 'id') => {
    navigator.clipboard.writeText(field === 'username' ? room.username : room.partner_id)
    setCopiedField(field)
    setMenuOpen(false)
    setTimeout(() => setCopiedField(null), 2000)
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-bg-primary">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-black/20 px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-8 w-8 items-center justify-center rounded text-text-muted hover:bg-bg-modifier-hover hover:text-text-normal lg:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <Avatar className="h-8 w-8">
            <AvatarImage src={avatarUrl} alt={room.username} />
            <AvatarFallback className="bg-brand text-xs text-white">{room.username.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <div className="text-base font-semibold text-text-normal">{room.username}</div>
            <div className="text-xs capitalize text-text-muted">{room.status}</div>
          </div>
        </div>

        <div className="flex items-center gap-1 text-interactive-normal">
          <DmHeaderButton icon={Phone} label="Voice call" onClick={() => handleCall('voice')} />
          <DmHeaderButton icon={Video} label="Video call" onClick={() => handleCall('video')} />
          <DmHeaderButton icon={UserPlus} label="Add friends to DM" onClick={() => toast('Group DMs coming soon')} />
          <div className="relative">
            <DmHeaderButton icon={MoreVertical} label="More" onClick={() => setMenuOpen((v) => !v)} />
            {menuOpen && (
              <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded bg-bg-floating p-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => copy('username')}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-text-normal hover:bg-bg-modifier-hover"
                >
                  {copiedField === 'username' ? <Check className="h-4 w-4 text-status-online" /> : <Copy className="h-4 w-4" />}
                  {copiedField === 'username' ? 'Copied!' : 'Copy Username'}
                </button>
                <button
                  type="button"
                  onClick={() => copy('id')}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-text-normal hover:bg-bg-modifier-hover"
                >
                  {copiedField === 'id' ? <Check className="h-4 w-4 text-status-online" /> : <Copy className="h-4 w-4" />}
                  {copiedField === 'id' ? 'Copied!' : 'Copy User ID'}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <MessageList messages={messages} currentUserId={user?.id} />
      <Composer channelName={room.username} onSend={handleSend} />
    </div>
  )
}

function DmHeaderButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded p-1.5 text-interactive-normal transition-colors hover:bg-bg-modifier-hover hover:text-interactive-hover"
      aria-label={label}
      title={label}
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}
