import { useState } from 'react'
import { Plus, Compass, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface AddServerModalProps {
  children: React.ReactNode
}

export function AddServerModal({ children }: AddServerModalProps) {
  const [step, setStep] = useState<'menu' | 'create' | 'join'>('menu')
  const [serverName, setServerName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [open, setOpen] = useState(false)

  const handleClose = () => {
    setOpen(false)
    setStep('menu')
    setServerName('')
    setInviteCode('')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="max-w-[440px] gap-0 overflow-hidden rounded-[4px] border-none bg-bg-secondary p-0 text-text-normal shadow-2xl"
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 z-10 flex h-6 w-6 items-center justify-center rounded-full text-text-muted hover:text-text-normal"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {step === 'menu' && (
          <div className="p-4 text-center">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-white">Create or join a server</DialogTitle>
            </DialogHeader>
            <p className="mb-6 mt-2 text-sm text-text-muted">
              A server is where you and your friends hang out.
            </p>

            <div className="flex flex-col gap-3">
              <OptionCard
                icon={Plus}
                title="Create My Own"
                description="For me and my friends"
                onClick={() => setStep('create')}
              />
              <OptionCard
                icon={Compass}
                title="Join a Server"
                description="Using an invite code"
                onClick={() => setStep('join')}
              />
            </div>
          </div>
        )}

        {step === 'create' && (
          <div className="p-4 text-center">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-white">Create your server</DialogTitle>
            </DialogHeader>
            <p className="mb-6 mt-2 text-sm text-text-muted">
              Give your new server a personality with a name.
            </p>

            <div className="text-left">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-text-muted">
                Server Name
              </label>
              <Input
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                placeholder="Enter server name"
                className="h-10 rounded-[3px] border-transparent bg-bg-tertiary px-3 text-sm text-text-normal placeholder:text-text-muted focus:border-brand focus:bg-bg-primary"
              />
            </div>

            <div className="mt-6 flex justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep('menu')}
                className="text-text-muted hover:text-text-normal"
              >
                Back
              </Button>
              <Button
                type="button"
                disabled={!serverName.trim()}
                onClick={handleClose}
                className="rounded-[3px] bg-brand px-6 text-white hover:bg-brand-hover disabled:opacity-50"
              >
                Create
              </Button>
            </div>
          </div>
        )}

        {step === 'join' && (
          <div className="p-4 text-center">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-white">Join a server</DialogTitle>
            </DialogHeader>
            <p className="mb-6 mt-2 text-sm text-text-muted">
              Enter an invite below to join an existing server.
            </p>

            <div className="text-left">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-text-muted">
                Invite Link
              </label>
              <Input
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="https://discord.gg/..."
                className="h-10 rounded-[3px] border-transparent bg-bg-tertiary px-3 text-sm text-text-normal placeholder:text-text-muted focus:border-brand focus:bg-bg-primary"
              />
              <p className="mt-2 text-xs text-text-muted">Invites should look like abc123 or full URLs.</p>
            </div>

            <div className="mt-6 flex justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep('menu')}
                className="text-text-muted hover:text-text-normal"
              >
                Back
              </Button>
              <Button
                type="button"
                disabled={!inviteCode.trim()}
                onClick={handleClose}
                className="rounded-[3px] bg-brand px-6 text-white hover:bg-brand-hover disabled:opacity-50"
              >
                Join Server
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function OptionCard({
  icon: Icon,
  title,
  description,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-4 rounded-[4px] border border-transparent bg-bg-primary p-4 text-left transition-colors',
        'hover:border-text-muted hover:bg-bg-modifier-hover'
      )}
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-bg-secondary text-brand">
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <div className="text-base font-semibold text-white">{title}</div>
        <div className="text-sm text-text-muted">{description}</div>
      </div>
    </button>
  )
}
