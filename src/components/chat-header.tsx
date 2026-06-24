import { useState } from 'react'
import { Hash, Pin, PinOff, Bell, BellOff, Users, Menu } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { InboxPopover } from '@/components/inbox-popover'
import { cn } from '@/lib/utils'

interface ChatHeaderProps {
  channelName: string
  topic?: string
  onMenuClick?: () => void
  membersVisible?: boolean
  onToggleMembers?: () => void
}

export function ChatHeader({
  channelName,
  topic,
  onMenuClick,
  membersVisible,
  onToggleMembers,
}: ChatHeaderProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-black/20 px-4 shadow-sm">
      <div className="flex items-center gap-2 overflow-hidden">
        <button
          type="button"
          onClick={onMenuClick}
          className="flex h-8 w-8 items-center justify-center rounded text-text-muted hover:bg-bg-modifier-hover hover:text-text-normal lg:hidden"
          aria-label="Open channel list"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Hash className="h-6 w-6 shrink-0 text-text-muted" />
        <h1 className="truncate text-base font-semibold text-text-normal">{channelName}</h1>
        {topic && (
          <>
            <span className="mx-2 h-4 w-[1px] bg-interactive-muted" />
            <span className="truncate text-sm text-text-muted">{topic}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 text-interactive-normal">
        <ToggleHeaderButton icon={Pin} activeIcon={PinOff} label="Pinned Messages" />
        <ToggleHeaderButton icon={Bell} activeIcon={BellOff} label="Mute Channel" />
        <HeaderButton
          icon={Users}
          label={membersVisible ? 'Hide Member List' : 'Show Member List'}
          onClick={onToggleMembers}
        />
        <InboxPopover />
      </div>
    </header>
  )
}

function HeaderButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick?: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className="flex h-6 w-6 items-center justify-center rounded transition-colors hover:text-interactive-hover"
        >
          <Icon className="h-5 w-5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="border-none bg-bg-floating text-text-normal">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

function ToggleHeaderButton({
  icon: Icon,
  activeIcon: ActiveIcon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>
  activeIcon: React.ComponentType<{ className?: string }>
  label: string
}) {
  const [active, setActive] = useState(false)
  const CurrentIcon = active ? ActiveIcon : Icon
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => setActive((v) => !v)}
          aria-label={label}
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded transition-colors',
            active ? 'text-status-online' : 'hover:text-interactive-hover'
          )}
        >
          <CurrentIcon className="h-5 w-5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="border-none bg-bg-floating text-text-normal">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
