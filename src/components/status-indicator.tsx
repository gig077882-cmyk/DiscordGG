import { cn } from '@/lib/utils'
import type { User } from '@/data/mock'

interface StatusIndicatorProps {
  status: User['status']
  className?: string
}

export function StatusIndicator({ status, className }: StatusIndicatorProps) {
  return (
    <span
      className={cn(
        'absolute block rounded-full',
        status === 'online' && 'bg-status-online',
        status === 'idle' && 'bg-status-idle',
        status === 'dnd' && 'bg-status-dnd',
        status === 'offline' && 'bg-status-offline',
        status === 'streaming' && 'bg-status-streaming',
        className
      )}
      aria-hidden="true"
    />
  )
}
