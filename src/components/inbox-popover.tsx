import { Inbox, Check, Trash2, Bell } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { useNotifications } from '@/hooks/use-notifications'
import { cn } from '@/lib/utils'

export function InboxPopover() {
  const { notifications, unreadCount, markRead, markAllRead, remove } = useNotifications()

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative flex h-6 w-6 items-center justify-center rounded text-interactive-normal transition-colors hover:text-interactive-hover"
          aria-label="Inbox"
        >
          <Inbox className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 border-none bg-bg-floating p-0">
        <div className="flex items-center justify-between border-b border-black/10 p-3">
          <div className="flex items-center gap-2 text-base font-semibold text-text-normal">
            <Bell className="h-4 w-4" />
            Inbox
            {unreadCount > 0 && (
              <span className="rounded-full bg-danger px-2 py-0.5 text-xs text-white">{unreadCount}</span>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={markAllRead} className="h-7 text-xs text-text-link">
            Mark all read
          </Button>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 && (
            <div className="p-6 text-center text-sm text-text-muted">No notifications yet</div>
          )}
          {notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                'flex items-start gap-2 border-b border-black/5 p-3 last:border-0',
                !n.read && 'bg-brand/5'
              )}
            >
              <div className="flex-1 text-sm text-text-normal">
                <NotificationBody notification={n} />
                <div className="mt-1 text-xs text-text-muted">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              <div className="flex flex-col gap-1">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="rounded p-1 text-text-muted hover:bg-bg-modifier-hover hover:text-text-normal"
                    aria-label="Mark as read"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(n.id)}
                  className="rounded p-1 text-text-muted hover:bg-bg-modifier-hover hover:text-danger"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function NotificationBody({ notification }: { notification: { type: string; payload: Record<string, unknown> } }) {
  if (notification.type === 'dm_message') {
    const message = notification.payload.message as { author?: { username?: string }; content?: string }
    return (
      <div>
        <span className="font-semibold">{message?.author?.username ?? 'Someone'}</span> sent you a message:{' '}
        <span className="text-text-muted">{message?.content ?? ''}</span>
      </div>
    )
  }
  if (notification.type === 'channel_message') {
    const message = notification.payload.message as { author?: { username?: string }; content?: string }
    return (
      <div>
        <span className="font-semibold">{message?.author?.username ?? 'Someone'}</span> posted in a channel:{' '}
        <span className="text-text-muted">{message?.content ?? ''}</span>
      </div>
    )
  }
  return <div>New notification</div>
}
