import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { User } from '@/data/mock'
import { StatusIndicator } from './status-indicator'

interface MembersSidebarProps {
  members: User[]
}

export function MembersSidebar({ members }: MembersSidebarProps) {
  const roles = Array.from(new Set(members.map((m) => m.role).filter(Boolean)))

  return (
    <aside className="flex w-[240px] shrink-0 flex-col bg-bg-secondary px-4 py-4">
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-6">
          {roles.map((role) => (
            <div key={role}>
              <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
                {role} — {members.filter((m) => m.role === role).length}
              </h3>
              <div className="flex flex-col gap-[2px]">
                {members
                  .filter((m) => m.role === role)
                  .map((member) => (
                    <MemberRow key={member.id} member={member} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </aside>
  )
}

function MemberRow({ member }: { member: User }) {
  return (
    <button
      type="button"
      className="group flex h-[42px] w-full items-center gap-3 rounded px-2 hover:bg-bg-modifier-hover"
    >
      <div className="relative">
        <Avatar className="h-8 w-8">
          <AvatarImage src={member.avatar} alt={member.name} />
          <AvatarFallback className="bg-brand text-xs text-white">{member.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <StatusIndicator status={member.status} className="bottom-0 right-0 h-3.5 w-3.5 ring-2 ring-bg-secondary" />
      </div>

      <div className="flex min-w-0 flex-col items-start">
        <span className="truncate text-sm font-medium text-text-normal group-hover:text-white">
          {member.displayName ?? member.name}
        </span>
        {member.activity && <span className="truncate text-xs text-text-muted">{member.activity}</span>}
      </div>
    </button>
  )
}
