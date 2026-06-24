import { useState, useMemo, useEffect, useRef } from 'react'
import { ServerRail } from '@/components/server-rail'
import { ChannelSidebar } from '@/components/channel-sidebar'
import { ChatHeader } from '@/components/chat-header'
import { MessageList } from '@/components/message-list'
import { Composer } from '@/components/composer'
import { MembersSidebar } from '@/components/members-sidebar'
import { api, API_URL, connectSocket, disconnectSocket, getSocket } from '@/lib/api'
import { useAuth } from '@/context/auth-context'
import { currentUser as mockUser } from '@/data/mock'
import type { Message, User } from '@/data/mock'

interface Server {
  id: string
  name: string
  icon?: string
}

interface Channel {
  id: string
  name: string
  type: 'text' | 'voice'
  category?: string
}

interface ApiMessage {
  id: string
  content: string
  createdAt: string
  attachment?: string
  edited?: boolean
  author: { id: string; username: string; avatar?: string }
}

export default function MainChatPage() {
  const { user } = useAuth()
  const [servers, setServers] = useState<Server[]>([])
  const [activeServerId, setActiveServerId] = useState<string | null>(null)
  const [channels, setChannels] = useState<Channel[]>([])
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [members, setMembers] = useState<User[]>([])
  const [showChannelSidebar, setShowChannelSidebar] = useState(false)
  const [showMembersSidebar, setShowMembersSidebar] = useState(true)
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null)

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId),
    [channels, activeChannelId]
  )

  const activeServer = useMemo(
    () => servers.find((s) => s.id === activeServerId),
    [servers, activeServerId]
  )

  // Load servers
  useEffect(() => {
    api('/servers')
      .then((data: Server[]) => {
        setServers(data)
        setActiveServerId((prev) => (data.length > 0 && !prev ? data[0].id : prev))
      })
      .catch(console.error)
  }, [])

  // Load channels and members when server changes
  useEffect(() => {
    if (!activeServerId) return
    api(`/servers/${activeServerId}/channels`)
      .then((data: Channel[]) => {
        setChannels(data)
        const firstText = data.find((c) => c.type === 'text')
        setActiveChannelId(firstText?.id ?? data[0]?.id)
      })
      .catch(console.error)
    api(`/servers/${activeServerId}/members`)
      .then((data: User[]) => {
        setMembers(
          data.map((m) => ({
            ...m,
            avatar: m.avatar ?? `https://i.pravatar.cc/128?u=${m.name}`,
            role: (m.role ?? 'MEMBERS').toUpperCase(),
          }))
        )
      })
      .catch(console.error)
  }, [activeServerId])

  // Load messages when channel changes
  useEffect(() => {
    if (!activeChannelId) return
    api(`/servers/${activeServerId}/messages/${activeChannelId}`)
      .then((data: ApiMessage[]) => {
        setMessages(
          data.map((m) => ({
            id: m.id,
            content: m.content,
            timestamp: new Date(m.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
            attachment: m.attachment,
            edited: m.edited,
            author: {
              id: m.author.id,
              name: m.author.username,
              avatar: m.author.avatar ?? `https://i.pravatar.cc/128?u=${m.author.username}`,
              status: 'online' as const,
            },
          }))
        )
      })
      .catch(console.error)
  }, [activeChannelId, activeServerId])

  // Socket setup
  useEffect(() => {
    const socket = connectSocket()
    socketRef.current = socket

    const onMessage = (msg: ApiMessage) => {
      setMessages((prev) => [
        ...prev,
        {
          id: msg.id,
          content: msg.content,
          timestamp: new Date(msg.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
          attachment: msg.attachment,
          edited: msg.edited,
          author: {
            id: msg.author.id,
            name: msg.author.username,
            avatar: msg.author.avatar ?? `https://i.pravatar.cc/128?u=${msg.author.username}`,
            status: 'online' as const,
          },
        },
      ])
    }

    const onEdited = ({ messageId, content }: { messageId: string; content: string }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, content, edited: true } : m))
      )
    }

    const onDeleted = ({ messageId }: { messageId: string }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId))
    }

    const onStatus = ({ userId, status }: { userId: string; status: User['status'] }) => {
      setMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, status } : m)))
    }

    socket.on('new_message', onMessage)
    socket.on('message_edited', onEdited)
    socket.on('message_deleted', onDeleted)
    socket.on('user_status_changed', onStatus)
    return () => {
      socket.off('new_message', onMessage)
      socket.off('message_edited', onEdited)
      socket.off('message_deleted', onDeleted)
      socket.off('user_status_changed', onStatus)
      disconnectSocket()
    }
  }, [])

  // Join/leave channels
  useEffect(() => {
    if (!activeChannelId || !socketRef.current) return
    socketRef.current.emit('join_channel', activeChannelId)
    return () => {
      socketRef.current?.emit('leave_channel', activeChannelId)
    }
  }, [activeChannelId])

  const handleSend = (text: string, attachment?: string) => {
    if (!activeChannelId || !socketRef.current) return
    socketRef.current.emit('send_message', { channelId: activeChannelId, content: text, attachment })
  }

  const handleEditMessage = (messageId: string, content: string) => {
    socketRef.current?.emit('edit_message', { messageId, content })
  }

  const handleDeleteMessage = (messageId: string) => {
    socketRef.current?.emit('delete_message', { messageId })
  }

  const handleSelectChannel = (id: string) => {
    setActiveChannelId(id)
    setShowChannelSidebar(false)
  }

  const avatarUrl = user?.avatar
    ? user.avatar.startsWith('http')
      ? user.avatar
      : `${API_URL}${user.avatar}`
    : `https://i.pravatar.cc/128?u=${user?.username ?? 'user'}`

  const currentUser = user
    ? {
        id: user.id,
        name: user.username,
        displayName: user.username,
        avatar: avatarUrl,
        status: 'online' as const,
      }
    : mockUser

  const serverList = servers.map((s) => ({
    id: s.id,
    name: s.name,
    icon: 'gamepad-2',
    active: s.id === activeServerId,
  }))

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg-primary">
      <div className="hidden sm:flex">
        <ServerRail servers={serverList} onSelectServer={setActiveServerId} />
      </div>

      <div className={showChannelSidebar ? 'absolute inset-y-0 left-0 z-30 flex sm:static' : 'hidden sm:flex'}>
        <ChannelSidebar
          channels={channels}
          currentUser={currentUser}
          serverId={activeServerId ?? undefined}
          serverName={activeServer?.name}
          activeChannelId={activeChannelId ?? undefined}
          onSelectChannel={handleSelectChannel}
        />
      </div>

      {showChannelSidebar && (
        <button
          type="button"
          className="absolute inset-0 z-20 bg-black/50 sm:hidden"
          onClick={() => setShowChannelSidebar(false)}
          aria-label="Close channel list"
        />
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          channelName={activeChannel?.name ?? 'general'}
          topic="General discussion for everyone"
          onMenuClick={() => setShowChannelSidebar(true)}
          membersVisible={showMembersSidebar}
          onToggleMembers={() => setShowMembersSidebar((v) => !v)}
        />
        <MessageList
          messages={messages}
          currentUserId={currentUser.id}
          onEditMessage={handleEditMessage}
          onDeleteMessage={handleDeleteMessage}
        />
        <Composer channelName={activeChannel?.name ?? 'general'} onSend={handleSend} />
      </main>

      {showMembersSidebar && (
        <div className="hidden lg:flex">
          <MembersSidebar members={members} />
        </div>
      )}
    </div>
  )
}
