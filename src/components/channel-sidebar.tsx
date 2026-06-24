import { useState } from 'react'
import { ChevronDown, Hash, Volume2, Plus, UserPlus, Copy, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CreateChannelModal } from './create-channel-modal'
import { api } from '@/lib/api'
import type { Channel, User } from '@/data/mock'
import { UserPanel } from './user-panel'

interface ChannelSidebarProps {
  channels: Channel[]
  currentUser: User
  serverId?: string
  serverName?: string
  activeChannelId?: string
  onSelectChannel?: (channelId: string) => void
}

export function ChannelSidebar({ channels, currentUser, serverId, serverName = 'Server', activeChannelId, onSelectChannel }: ChannelSidebarProps) {
  const categories = Array.from(new Set(channels.map((c) => c.category).filter(Boolean)))
  const [channelList, setChannelList] = useState(channels)
  const [menuOpen, setMenuOpen] = useState(false)
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleCreateInvite = async () => {
    if (!serverId) return
    try {
      const data = await api(`/servers/${serverId}/invite`, { method: 'POST' })
      setInviteCode(data.inviteCode)
    } catch (err) {
      console.error(err)
    }
  }

  const copyInvite = () => {
    if (!inviteCode) return
    navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCreateChannel = (name: string, type: 'text' | 'voice') => {
    setChannelList((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        name,
        type,
        category: type === 'text' ? 'TEXT CHANNELS' : 'VOICE CHANNELS',
      },
    ])
  }

  return (
    <aside className="flex w-[240px] shrink-0 flex-col bg-bg-secondary">
      <header className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-12 w-full cursor-pointer items-center justify-between px-4 shadow-[0_1px_0_rgba(0,0,0,0.2)] hover:bg-bg-modifier-hover"
        >
          <h2 className="truncate text-base font-semibold text-text-normal">{serverName}</h2>
          <ChevronDown className="h-5 w-5 text-text-normal" />
        </button>

        {menuOpen && (
          <div className="absolute left-2 right-2 top-11 z-20 rounded bg-bg-floating p-2 shadow-lg">
            <button
              type="button"
              onClick={handleCreateInvite}
              className="flex w-full items-center gap-2 rounded px-2 py-2 text-sm font-medium text-text-normal hover:bg-bg-modifier-hover"
            >
              <UserPlus className="h-4 w-4" />
              Invite People
            </button>
            {inviteCode && (
              <div className="mt-2 flex items-center gap-2 rounded bg-bg-tertiary px-2 py-1.5">
                <span className="flex-1 text-xs font-mono text-text-normal">{inviteCode}</span>
                <button
                  type="button"
                  onClick={copyInvite}
                  className="text-interactive-normal hover:text-interactive-hover"
                  aria-label="Copy invite code"
                >
                  {copied ? <Check className="h-4 w-4 text-status-online" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <ScrollArea className="flex-1">
        <div className="px-2 pb-2 pt-4">
          {categories.map((category) => (
            <div key={category} className="mb-4">
              <div className="group mb-1 flex w-full items-center justify-between px-1 py-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
                <span className="flex items-center gap-0.5">
                  <ChevronDown className="h-3 w-3" />
                  {category}
                </span>
                <CreateChannelModal onCreate={handleCreateChannel}>
                  <button
                    type="button"
                    className="flex h-5 w-5 items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100 hover:bg-bg-modifier-hover hover:text-text-normal"
                    aria-label="Create Channel"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </CreateChannelModal>
              </div>

              <div className="flex flex-col gap-[2px]">
                {channelList
                  .filter((c) => c.category === category)
                  .map((channel) => (
                    <ChannelRow
                      key={channel.id}
                      channel={channel}
                      active={channel.id === activeChannelId}
                      onClick={() => onSelectChannel?.(channel.id)}
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      <UserPanel user={currentUser} />
    </aside>
  )
}

function ChannelRow({
  channel,
  active,
  onClick,
}: {
  channel: Channel
  active?: boolean
  onClick?: () => void
}) {
  const Icon = channel.type === 'voice' ? Volume2 : Hash

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex h-[34px] w-full items-center gap-1.5 rounded px-2 text-base transition-colors active:scale-[0.98]',
        active && 'bg-bg-modifier-active text-white',
        !active && 'text-text-muted hover:bg-bg-modifier-hover hover:text-text-normal',
        channel.muted && !active && 'text-interactive-muted'
      )}
    >
      <Icon className={cn('h-5 w-5 shrink-0', active ? 'text-text-muted' : 'text-text-muted group-hover:text-text-muted')} />
      <span className={cn('flex-1 truncate text-left text-[15px]', channel.unread && !active && 'font-medium text-text-normal')}>
        {channel.name}
      </span>
      {channel.unread && !active && <span className="h-2 w-2 shrink-0 rounded-full bg-unread" />}
    </button>
  )
}
