import { Plus, Compass, Gamepad2, Code2, Music, Palette } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AddServerModal } from './add-server-modal'
import { JoinServerModal } from './join-server-modal'
import type { Server } from '@/data/mock'

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  'gamepad-2': Gamepad2,
  'code-2': Code2,
  music: Music,
  palette: Palette,
}

function DiscordLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  )
}

interface ServerRailProps {
  servers: Server[]
  onSelectServer?: (serverId: string) => void
}

export function ServerRail({ servers, onSelectServer }: ServerRailProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const isHome = location.pathname === '/' || location.pathname === '/friends'

  return (
    <nav className="flex w-[72px] shrink-0 flex-col items-center gap-2 overflow-y-auto bg-bg-secondary-alt py-3">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => navigate('/friends')}
            className={cn(
              'group relative flex h-12 w-12 items-center justify-center rounded-[18px] bg-bg-primary text-brand transition-all duration-200 hover:rounded-[18px] hover:bg-bg-primary hover:text-brand',
              isHome && 'rounded-[18px]'
            )}
            aria-label="Direct Messages"
          >
            {isHome && <span className="absolute -left-[17px] top-1/2 h-10 w-1 -translate-y-1/2 rounded-r bg-white" />}
            <DiscordLogo className="h-7 w-7" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" className="border-none bg-bg-floating text-text-normal">
          Direct Messages
        </TooltipContent>
      </Tooltip>

      <div className="my-1 h-[2px] w-8 rounded bg-bg-tertiary" />

      {servers
        .filter((s) => s.id !== 'home')
        .map((server) => {
          const Icon = iconMap[server.icon] ?? Gamepad2
          const active = server.active
          return (
            <Tooltip key={server.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => onSelectServer?.(server.id)}
                  className={cn(
                    'group relative flex h-12 w-12 items-center justify-center rounded-[50%] text-white transition-all duration-200 hover:rounded-[16px]',
                    active && 'rounded-[16px] bg-brand',
                    !active && 'bg-bg-secondary hover:bg-brand'
                  )}
                  aria-label={server.name}
                >
                  {server.unread && !active && (
                    <span className="absolute -left-[17px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-r bg-white" />
                  )}
                  {active && (
                    <span className="absolute -left-[17px] top-1/2 h-10 w-1 -translate-y-1/2 rounded-r bg-white" />
                  )}
                  <Icon className="h-6 w-6" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="border-none bg-bg-floating text-text-normal">
                {server.name}
              </TooltipContent>
            </Tooltip>
          )
        })}

      <div className="my-1 h-[2px] w-8 rounded bg-bg-tertiary" />

      <AddServerModal>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="group relative flex h-12 w-12 items-center justify-center rounded-[50%] bg-bg-secondary text-status-online transition-all duration-200 hover:rounded-[16px] hover:bg-status-online hover:text-white"
              aria-label="Add a Server"
            >
              <Plus className="h-6 w-6" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="border-none bg-bg-floating text-text-normal">
            Add a Server
          </TooltipContent>
        </Tooltip>
      </AddServerModal>

      <JoinServerModal>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="group relative flex h-12 w-12 items-center justify-center rounded-[50%] bg-bg-secondary text-status-online transition-all duration-200 hover:rounded-[16px] hover:bg-status-online hover:text-white"
              aria-label="Explore Discoverable Servers"
            >
              <Compass className="h-6 w-6" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="border-none bg-bg-floating text-text-normal">
            Explore Discoverable Servers
          </TooltipContent>
        </Tooltip>
      </JoinServerModal>
    </nav>
  )
}
