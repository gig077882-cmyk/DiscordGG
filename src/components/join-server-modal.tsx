import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

export function JoinServerModal({ children }: { children: React.ReactNode }) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api('/servers/join', { method: 'POST', body: JSON.stringify({ code: code.trim().toUpperCase() }) })
      setOpen(false)
      window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="border-none bg-bg-floating text-text-normal">
        <DialogHeader>
          <DialogTitle>Join a Server</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-text-muted">
              Invite Code
            </label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter an invite code"
              className="h-10 border-transparent bg-bg-tertiary text-text-normal placeholder:text-text-muted"
            />
          </div>
          {error && <p className="text-xs font-medium text-danger">{error}</p>}
          <Button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full bg-brand text-white hover:bg-brand-hover disabled:opacity-50"
          >
            {loading ? 'Joining...' : 'Join Server'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
