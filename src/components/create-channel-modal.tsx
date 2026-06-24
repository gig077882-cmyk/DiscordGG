import { useState } from 'react'
import { Hash, Volume2, X } from 'lucide-react'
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

interface CreateChannelModalProps {
  children: React.ReactNode
  onCreate?: (name: string, type: 'text' | 'voice') => void
}

export function CreateChannelModal({ children, onCreate }: CreateChannelModalProps) {
  const [name, setName] = useState('')
  const [type, setType] = useState<'text' | 'voice'>('text')
  const [open, setOpen] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onCreate?.(name.trim(), type)
    setOpen(false)
    setName('')
    setType('text')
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
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4 z-10 flex h-6 w-6 items-center justify-center rounded-full text-text-muted hover:text-text-normal"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <form onSubmit={handleSubmit} className="p-4 text-center">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white">Create Channel</DialogTitle>
          </DialogHeader>
          <p className="mb-6 mt-2 text-sm text-text-muted">In Text Channels</p>

          <div className="mb-6 text-left">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-text-muted">
              Channel Type
            </label>
            <div className="flex flex-col gap-2">
              <TypeOption
                icon={Hash}
                title="Text"
                description="Post images, GIFs, stickers, opinions, and puns"
                selected={type === 'text'}
                onClick={() => setType('text')}
              />
              <TypeOption
                icon={Volume2}
                title="Voice"
                description="Hang out together with voice, video, and screen share"
                selected={type === 'voice'}
                onClick={() => setType('voice')}
              />
            </div>
          </div>

          <div className="text-left">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-text-muted">
              Channel Name
            </label>
            <div className="relative">
              {type === 'text' ? (
                <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              ) : (
                <Volume2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              )}
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="new-channel"
                className="h-10 rounded-[3px] border-transparent bg-bg-tertiary pl-9 pr-3 text-sm text-text-normal placeholder:text-text-muted focus:border-brand focus:bg-bg-primary"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="text-text-muted hover:text-text-normal"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!name.trim()}
              className="rounded-[3px] bg-brand px-6 text-white hover:bg-brand-hover disabled:opacity-50"
            >
              Create Channel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function TypeOption({
  icon: Icon,
  title,
  description,
  selected,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-[4px] border p-3 text-left transition-colors',
        selected
          ? 'border-brand bg-brand/10'
          : 'border-transparent bg-bg-tertiary hover:bg-bg-modifier-hover'
      )}
    >
      <Icon className="h-5 w-5 shrink-0 text-text-muted" />
      <div className="flex-1">
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-text-muted">{description}</div>
      </div>
      <div
        className={cn(
          'flex h-4 w-4 items-center justify-center rounded-full border',
          selected ? 'border-brand bg-brand' : 'border-text-muted'
        )}
      >
        {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
      </div>
    </button>
  )
}
