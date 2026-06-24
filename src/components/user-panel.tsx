import { Mic, MicOff, Headphones, HeadphoneOff, Settings } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import type { User } from '@/data/mock'
import { StatusIndicator } from './status-indicator'
import { useCall } from '@/context/call-context'
import { cn } from '@/lib/utils'

interface UserPanelProps {
  user: User
}

export function UserPanel({ user }: UserPanelProps) {
  const navigate = useNavigate()
  const call = useCall()
  const inCall = !!call.activeCall

  const muted = inCall ? call.isMuted : false
  const deafened = inCall ? call.isDeafened : false

  const toggleMute = () => {
    if (inCall) {
      call.toggleMute()
    }
  }

  const toggleDeafen = () => {
    if (inCall) {
      call.toggleDeafen()
    }
  }

  return (
    <div className="flex h-[53px] items-center gap-2 bg-bg-user-panel px-2">
      <button type="button" className="relative flex items-center gap-2 rounded px-1 py-0.5 hover:bg-bg-modifier-hover">
        <Avatar className="h-8 w-8">
          <AvatarImage src={user.avatar} alt={user.name} />
          <AvatarFallback className="bg-brand text-xs text-white">{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <StatusIndicator status={user.status} className="bottom-0 right-0 h-3.5 w-3.5 ring-2 ring-bg-secondary-alt" />
      </button>

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <span className="truncate text-sm font-medium text-text-normal">{user.displayName ?? user.name}</span>
        <span className="truncate text-xs text-text-muted">{statusLabel(user.status)}</span>
      </div>

      <div className="flex items-center gap-0.5">
        <PanelButton
          icon={muted ? MicOff : Mic}
          label={muted ? 'Unmute' : 'Mute'}
          active={muted}
          onClick={toggleMute}
          disabled={!inCall}
        />
        <PanelButton
          icon={deafened ? HeadphoneOff : Headphones}
          label={deafened ? 'Undeafen' : 'Deafen'}
          active={deafened}
          onClick={toggleDeafen}
          disabled={!inCall}
        />
        <PanelButton icon={Settings} label="User Settings" onClick={() => navigate('/settings')} />
      </div>
    </div>
  )
}

function PanelButton({
  icon: Icon,
  label,
  onClick,
  active,
  disabled,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick?: () => void
  active?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded transition-colors',
        active
          ? 'bg-danger/10 text-danger hover:bg-danger/20'
          : 'text-interactive-normal hover:bg-bg-modifier-hover hover:text-interactive-hover',
        disabled && 'cursor-not-allowed opacity-40'
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}

function statusLabel(status: User['status']) {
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
