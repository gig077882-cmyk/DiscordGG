import { useState, useEffect, useRef } from 'react'
import {
  User,
  Zap,
  MessageSquare,
  HelpCircle,
  MessageCircle,
  MoreVertical,
  Phone,
  Video,
  UserPlus,
  Check,
  X,
  Copy,
  Ban,
  UserMinus,
  Search,
  Users,
} from 'lucide-react'
import { ServerRail } from '@/components/server-rail'
import { UserPanel } from '@/components/user-panel'
import { StatusIndicator } from '@/components/status-indicator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DmChat } from '@/components/dm-chat'
import { InboxPopover } from '@/components/inbox-popover'
import { api, API_URL, connectSocket, disconnectSocket } from '@/lib/api'
import { useAuth } from '@/context/auth-context'
import { useCall } from '@/context/call-context'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { servers, currentUser } from '@/data/mock'
import type { User as UserType } from '@/data/mock'

interface Friend {
  id: string
  partnerId: string
  username: string
  avatar: string | null
  userStatus: string
  status: 'accepted' | 'pending' | 'blocked'
}

interface DmRoom {
  id: string
  partner_id: string
  username: string
  avatar: string | null
  status: string
  last_message: string | null
  unread?: number
}

const navItems = [
  { id: 'friends', label: 'Friends', icon: User },
  { id: 'nitro', label: 'Nitro', icon: Zap },
  { id: 'requests', label: 'Message Requests', icon: MessageSquare },
]

type FriendTab = 'online' | 'all' | 'pending' | 'blocked'

interface SearchedUser {
  id: string
  username: string
  avatar: string | null
  status: string
}

export default function FriendsPage() {
  useAuth()
  const [dmRooms, setDmRooms] = useState<DmRoom[]>([])
  const [activeRoom, setActiveRoom] = useState<DmRoom | null>(null)
  const [friends, setFriends] = useState<Friend[]>([])
  const [pending, setPending] = useState<Friend[]>([])
  const [blocked, setBlocked] = useState<Friend[]>([])
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchedUser[]>([])
  const [activeTab, setActiveTab] = useState<FriendTab>('online')
  const [addMode, setAddMode] = useState(false)
  const [addUsername, setAddUsername] = useState('')
  const [addLoading, setAddLoading] = useState(false)
  const { startCall } = useCall()
  const { toast } = useToast()

  const loadFriends = async () => {
    try {
      const [f, p, b] = await Promise.all([
        api('/friends'),
        api('/friends/pending'),
        api('/friends/blocked'),
      ])
      setFriends(f)
      setPending(p)
      setBlocked(b)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    api('/dms').then(setDmRooms).catch(console.error)
    loadFriends()
  }, [])

  useEffect(() => {
    const socket = connectSocket()
    const onStatus = ({ userId, status }: { userId: string; status: string }) => {
      setDmRooms((prev) => prev.map((r) => (r.partner_id === userId ? { ...r, status } : r)))
      setFriends((prev) =>
        prev.map((f) => (f.partnerId === userId ? { ...f, userStatus: status } : f))
      )
    }
    const onDmNotification = ({ roomId, message }: { roomId: string; message: { content: string } }) => {
      setDmRooms((prev) =>
        prev.map((r) =>
          r.id === roomId ? { ...r, last_message: message.content, unread: (r.unread ?? 0) + 1 } : r
        )
      )
    }
    const onDmRead = ({ roomId }: { roomId: string }) => {
      setDmRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, unread: 0 } : r)))
    }
    const onFriendRequest = () => loadFriends()
    const onFriendAccepted = () => loadFriends()

    socket.on('user_status_changed', onStatus)
    socket.on('dm_notification', onDmNotification)
    socket.on('dm_read', onDmRead)
    socket.on('friend_request', onFriendRequest)
    socket.on('friend_accepted', onFriendAccepted)
    return () => {
      socket.off('user_status_changed', onStatus)
      socket.off('dm_notification', onDmNotification)
      socket.off('dm_read', onDmRead)
      socket.off('friend_request', onFriendRequest)
      socket.off('friend_accepted', onFriendAccepted)
      disconnectSocket()
    }
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }
    const t = setTimeout(() => {
      api(`/users/search?q=${encodeURIComponent(query)}`)
        .then(setSearchResults)
        .catch(() => setSearchResults([]))
    }, 200)
    return () => clearTimeout(t)
  }, [query])

  const refreshRooms = async (selectId?: string) => {
    const rooms = await api('/dms')
    setDmRooms(rooms)
    if (selectId) {
      const selected = rooms.find((r: DmRoom) => r.id === selectId)
      if (selected) {
        setActiveRoom(selected)
        connectSocket().emit('mark_dm_read', selected.id)
      }
    }
  }

  const startDm = async (partnerId: string) => {
    try {
      const room = await api('/dms', { method: 'POST', body: JSON.stringify({ partnerId }) })
      await refreshRooms(room.id)
      setQuery('')
      setSearchResults([])
    } catch (err) {
      console.error(err)
    }
  }

  const sendFriendRequest = async () => {
    if (!addUsername.trim()) return
    setAddLoading(true)
    try {
      await api('/friends', { method: 'POST', body: JSON.stringify({ username: addUsername.trim() }) })
      toast(`Friend request sent to ${addUsername.trim()}`)
      setAddUsername('')
      setAddMode(false)
      loadFriends()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send request'
      toast(message)
    } finally {
      setAddLoading(false)
    }
  }

  const acceptRequest = async (id: string) => {
    try {
      await api(`/friends/${id}/accept`, { method: 'PATCH' })
      loadFriends()
    } catch (err) {
      console.error(err)
    }
  }

  const declineRequest = async (id: string) => {
    try {
      await api(`/friends/${id}/decline`, { method: 'PATCH' })
      loadFriends()
    } catch (err) {
      console.error(err)
    }
  }

  const removeFriend = async (id: string) => {
    try {
      await api(`/friends/${id}`, { method: 'DELETE' })
      loadFriends()
    } catch (err) {
      console.error(err)
    }
  }

  const blockFriend = async (id: string) => {
    try {
      await api(`/friends/${id}/block`, { method: 'POST' })
      loadFriends()
    } catch (err) {
      console.error(err)
    }
  }

  const displayedFriends =
    activeTab === 'online'
      ? friends.filter((f) => f.userStatus === 'online')
      : activeTab === 'all'
        ? friends
        : activeTab === 'pending'
          ? pending
          : blocked

  const tabCount = (tab: FriendTab) => {
    if (tab === 'online') return friends.filter((f) => f.userStatus === 'online').length
    if (tab === 'all') return friends.length
    if (tab === 'pending') return pending.length
    return blocked.length
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg-primary">
      <ServerRail servers={servers} />

      <aside className="flex w-[240px] shrink-0 flex-col bg-bg-secondary">
        <header className="flex h-12 items-center px-4 shadow-[0_1px_0_rgba(0,0,0,0.2)]">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find or start a conversation"
            className="h-7 w-full rounded bg-bg-tertiary px-2 text-sm text-text-normal placeholder:text-text-muted outline-none focus:ring-1 focus:ring-brand"
          />
        </header>

        {searchResults.length > 0 && (
          <div className="mx-2 mb-2 flex flex-col gap-[2px] rounded bg-bg-floating p-1 shadow-lg">
            {searchResults.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => startDm(u.id)}
                className="flex h-[34px] items-center gap-2 rounded px-2 text-left text-sm text-text-normal hover:bg-bg-modifier-hover"
              >
                <span className="font-medium">{u.username}</span>
                <span className="text-xs text-text-muted">Click to start DM</span>
              </button>
            ))}
          </div>
        )}

        <nav className="flex flex-col gap-[2px] px-2 pt-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveRoom(null)
                if (item.id === 'requests') setActiveTab('pending')
                else setActiveTab('online')
              }}
              className={cn(
                'flex h-[42px] items-center gap-3 rounded px-2 text-base font-medium transition-colors',
                item.id === 'friends' && !activeRoom && 'bg-bg-modifier-active text-text-normal',
                (item.id !== 'friends' || activeRoom) && 'text-text-muted hover:bg-bg-modifier-hover hover:text-text-normal'
              )}
            >
              <item.icon className="h-6 w-6 text-text-muted" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-4 px-4 pb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted">Direct Messages</h3>
        </div>

        <ScrollArea className="flex-1 px-2">
          <div className="flex flex-col gap-[2px]">
            {dmRooms.map((room) => (
              <DmRoomRow
                key={room.id}
                room={room}
                active={activeRoom?.id === room.id}
                onClick={() => {
                  setActiveRoom(room)
                  connectSocket().emit('mark_dm_read', room.id)
                  setDmRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, unread: 0 } : r)))
                }}
              />
            ))}
          </div>
        </ScrollArea>

        <UserPanel user={currentUser} />
      </aside>

      {activeRoom ? (
        <DmChat room={activeRoom} onBack={() => setActiveRoom(null)} />
      ) : (
        <main className="flex min-w-0 flex-1 flex-col bg-bg-primary">
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-black/20 px-4">
            <div className="flex items-center gap-2">
              <User className="h-6 w-6 text-text-muted" />
              <h1 className="text-base font-semibold text-text-normal">Friends</h1>
              <span className="mx-2 h-4 w-[1px] bg-interactive-muted" />
              <div className="flex items-center gap-2">
                {(['online', 'all', 'pending', 'blocked'] as FriendTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      'rounded px-2 py-1 text-sm font-medium transition-colors',
                      activeTab === tab && 'bg-bg-modifier-active text-white',
                      activeTab !== tab && 'text-text-normal hover:bg-bg-modifier-hover'
                    )}
                  >
                    {tabLabel(tab)}
                    {tabCount(tab) > 0 && (
                      <span className="ml-1.5 rounded-full bg-bg-modifier-active px-1.5 py-0 text-xs text-white">
                        {tabCount(tab)}
                      </span>
                    )}
                  </button>
                ))}
                <Button
                  onClick={() => setAddMode(true)}
                  className="h-7 rounded bg-[#248046] px-2 text-sm font-medium text-white hover:bg-[#1A6334]"
                >
                  Add Friend
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-interactive-normal">
              <button
                type="button"
                onClick={() => toast('Group DMs coming soon')}
                className="rounded p-1.5 hover:bg-bg-modifier-hover hover:text-interactive-hover"
                aria-label="New group DM"
              >
                <MessageCircle className="h-5 w-5" />
              </button>
              <InboxPopover />
              <button
                type="button"
                onClick={() => toast('Help coming soon')}
                className="rounded p-1.5 hover:bg-bg-modifier-hover hover:text-interactive-hover"
                aria-label="Help"
              >
                <HelpCircle className="h-5 w-5" />
              </button>
            </div>
          </header>

          {addMode && (
            <div className="mx-4 mt-4 rounded-lg bg-brand/10 p-4">
              <h2 className="text-lg font-semibold text-brand">Add Friend</h2>
              <p className="text-sm text-text-muted">Enter a username to send a friend request.</p>
              <div className="mt-3 flex gap-2">
                <Input
                  value={addUsername}
                  onChange={(e) => setAddUsername(e.target.value)}
                  placeholder="username"
                  className="h-10 bg-bg-tertiary text-text-normal"
                  onKeyDown={(e) => e.key === 'Enter' && sendFriendRequest()}
                />
                <Button
                  onClick={sendFriendRequest}
                  disabled={addLoading || !addUsername.trim()}
                  className="bg-brand text-white hover:bg-brand-hover disabled:opacity-50"
                >
                  {addLoading ? 'Sending...' : 'Send Request'}
                </Button>
                <Button variant="ghost" onClick={() => setAddMode(false)} className="text-text-muted">
                  Cancel
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-1 overflow-hidden">
            <ScrollArea className="flex-1 p-4">
              {activeTab === 'all' && (
                <div className="mb-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                    <Input
                      type="text"
                      placeholder="Search"
                      className="h-8 rounded bg-bg-tertiary border-transparent pl-9 pr-3 text-sm text-text-normal placeholder:text-text-muted"
                    />
                  </div>
                </div>
              )}
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
                {tabLabel(activeTab)} — {displayedFriends.length}
              </h2>

              {displayedFriends.length === 0 ? (
                <EmptyState tab={activeTab} />
              ) : (
                <div className="flex flex-col">
                  {displayedFriends.map((friend) =>
                    activeTab === 'pending' ? (
                      <PendingRow
                        key={friend.id}
                        friend={friend}
                        onAccept={() => acceptRequest(friend.id)}
                        onDecline={() => declineRequest(friend.id)}
                      />
                    ) : (
                      <FriendRow
                        key={friend.id}
                        friend={friend}
                        onMessage={() => startDm(friend.partnerId)}
                        onCall={() => {
                          startCall({ id: friend.partnerId, username: friend.username }, 'voice')
                          toast(`Calling ${friend.username}`)
                        }}
                        onVideo={() => {
                          startCall({ id: friend.partnerId, username: friend.username }, 'video')
                          toast(`Video calling ${friend.username}`)
                        }}
                        onRemove={() => removeFriend(friend.id)}
                        onBlock={() => blockFriend(friend.id)}
                      />
                    )
                  )}
                </div>
              )}
            </ScrollArea>

            <aside className="hidden w-[360px] shrink-0 border-l border-black/20 p-4 lg:block">
              <h2 className="mb-4 text-xl font-bold text-text-normal">Active Now</h2>
              <div className="flex flex-col gap-2">
                {friends.filter((f) => f.userStatus === 'online').length === 0 && (
                  <div className="rounded-lg bg-bg-floating p-4 text-sm text-text-muted">
                    No friends are active right now. Send a friend request to get started!
                  </div>
                )}
                {friends
                  .filter((f) => f.userStatus === 'online')
                  .map((f) => (
                    <button
                      key={f.partnerId}
                      type="button"
                      onClick={() => startDm(f.partnerId)}
                      className="rounded-lg bg-bg-floating p-3 text-left transition-colors hover:bg-bg-modifier-hover"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={avatarUrl(f.avatar)} alt={f.username} />
                            <AvatarFallback className="bg-brand text-base text-white">
                              {f.username.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <StatusIndicator
                            status={f.userStatus as UserType['status']}
                            className="bottom-0 right-0 h-3.5 w-3.5 ring-2 ring-bg-floating"
                          />
                        </div>
                        <div>
                          <div className="text-base font-semibold text-text-normal">{f.username}</div>
                          <div className="text-sm text-text-muted">{statusLabel(f.userStatus as UserType['status'])}</div>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </aside>
          </div>
        </main>
      )}
    </div>
  )
}

function DmRoomRow({ room, active, onClick }: { room: DmRoom; active?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-[42px] items-center gap-3 rounded px-2 transition-colors',
        active ? 'bg-bg-modifier-selected' : 'hover:bg-bg-modifier-hover'
      )}
    >
      <div className="relative h-8 w-8 shrink-0">
        <Avatar className="h-8 w-8">
          <AvatarImage src={avatarUrl(room.avatar)} alt={room.username} />
          <AvatarFallback className="bg-brand text-xs text-white">{room.username.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <StatusIndicator status={room.status as UserType['status']} className="bottom-0 right-0 h-3.5 w-3.5 ring-2 ring-bg-secondary" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
        <div className="flex w-full items-center gap-2">
          <span className="truncate text-sm font-medium text-text-normal">{room.username}</span>
          {!!room.unread && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
              {room.unread > 9 ? '9+' : room.unread}
            </span>
          )}
        </div>
        <span className="truncate text-xs text-text-muted">{room.last_message ?? statusLabel(room.status as UserType['status'])}</span>
      </div>
    </button>
  )
}

function FriendRow({
  friend,
  onMessage,
  onCall,
  onVideo,
  onRemove,
  onBlock,
}: {
  friend: Friend
  onMessage?: () => void
  onCall?: () => void
  onVideo?: () => void
  onRemove?: () => void
  onBlock?: () => void
}) {
  return (
    <div className="group flex h-[62px] items-center gap-3 rounded-lg px-2 transition-colors hover:bg-bg-modifier-hover">
      <div className="relative h-10 w-10 shrink-0">
        <Avatar className="h-10 w-10">
          <AvatarImage src={avatarUrl(friend.avatar)} alt={friend.username} />
          <AvatarFallback className="bg-brand text-base text-white">{friend.username.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <StatusIndicator status={friend.userStatus as UserType['status']} className="bottom-0 right-0 h-3.5 w-3.5 ring-2 ring-bg-primary" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-semibold text-text-normal">{friend.username}</span>
        <span className="text-sm text-text-muted">{statusLabel(friend.userStatus as UserType['status'])}</span>
      </div>
      <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
        <ActionButton icon={MessageCircle} label="Message" onClick={onMessage} />
        <ActionButton icon={Phone} label="Voice call" onClick={onCall} />
        <ActionButton icon={Video} label="Video call" onClick={onVideo} />
        <FriendActions friend={friend} onRemove={onRemove} onBlock={onBlock} />
      </div>
    </div>
  )
}

function PendingRow({
  friend,
  onAccept,
  onDecline,
}: {
  friend: Friend
  onAccept?: () => void
  onDecline?: () => void
}) {
  return (
    <div className="group flex h-[62px] items-center gap-3 rounded-lg px-2 transition-colors hover:bg-bg-modifier-hover">
      <div className="relative h-10 w-10 shrink-0">
        <Avatar className="h-10 w-10">
          <AvatarImage src={avatarUrl(friend.avatar)} alt={friend.username} />
          <AvatarFallback className="bg-brand text-base text-white">{friend.username.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <StatusIndicator status={friend.userStatus as UserType['status']} className="bottom-0 right-0 h-3.5 w-3.5 ring-2 ring-bg-primary" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-semibold text-text-normal">{friend.username}</span>
        <span className="text-sm text-text-muted">Incoming friend request</span>
      </div>
      <div className="flex items-center gap-2">
        <ActionButton icon={Check} label="Accept" onClick={onAccept} />
        <ActionButton icon={X} label="Decline" onClick={onDecline} />
      </div>
    </div>
  )
}

function FriendActions({
  friend,
  onRemove,
  onBlock,
}: {
  friend: Friend
  onRemove?: () => void
  onBlock?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [copiedField, setCopiedField] = useState<'username' | 'id' | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const copy = (field: 'username' | 'id') => {
    navigator.clipboard.writeText(field === 'username' ? friend.username : friend.partnerId)
    setCopiedField(field)
    setOpen(false)
    setTimeout(() => setCopiedField(null), 2000)
  }

  return (
    <div className="relative" ref={ref}>
      <ActionButton icon={MoreVertical} label="More" onClick={() => setOpen((v) => !v)} />
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded bg-bg-floating p-1 shadow-lg">
          <MenuItem icon={Copy} label={copiedField === 'username' ? 'Copied!' : 'Copy Username'} onClick={() => copy('username')} />
          <MenuItem icon={Copy} label={copiedField === 'id' ? 'Copied!' : 'Copy User ID'} onClick={() => copy('id')} />
          <MenuItem icon={UserMinus} label="Remove Friend" destructive onClick={() => { onRemove?.(); setOpen(false) }} />
          <MenuItem icon={Ban} label="Block" destructive onClick={() => { onBlock?.(); setOpen(false) }} />
        </div>
      )}
    </div>
  )
}

function MenuItem({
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
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-text-normal hover:bg-bg-modifier-hover',
        destructive && 'text-danger hover:text-danger'
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  )
}

function EmptyState({ tab }: { tab: FriendTab }) {
  const icons = {
    online: Users,
    all: Users,
    pending: UserPlus,
    blocked: Ban,
  }
  const titles = {
    online: 'No friends are online',
    all: 'You have no friends yet',
    pending: 'No pending friend requests',
    blocked: 'No blocked users',
  }
  const descriptions = {
    online: 'When a friend comes online, they will appear here.',
    all: 'Send a friend request to start building your list.',
    pending: 'Friend requests you send or receive will show up here.',
    blocked: 'Users you block will be listed here.',
  }
  const Icon = icons[tab]
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-bg-floating">
        <Icon className="h-10 w-10 text-text-muted" />
      </div>
      <h3 className="text-lg font-semibold text-text-normal">{titles[tab]}</h3>
      <p className="mt-1 max-w-xs text-sm text-text-muted">{descriptions[tab]}</p>
    </div>
  )
}

function ActionButton({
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
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-secondary text-interactive-normal transition-colors hover:bg-bg-modifier-hover hover:text-interactive-hover"
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}

function tabLabel(tab: FriendTab) {
  switch (tab) {
    case 'online':
      return 'Online'
    case 'all':
      return 'All'
    case 'pending':
      return 'Pending'
    case 'blocked':
      return 'Blocked'
  }
}

function statusLabel(status: UserType['status']) {
  switch (status) {
    case 'online':
      return 'Online'
    case 'idle':
      return 'Away'
    case 'dnd':
      return 'Do Not Disturb'
    case 'offline':
      return 'Invisible'
    case 'streaming':
      return 'Streaming'
  }
}

function avatarUrl(avatar: string | null) {
  if (!avatar) return undefined
  return avatar.startsWith('http') ? avatar : `${API_URL}${avatar}`
}
