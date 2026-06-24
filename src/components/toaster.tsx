import { useToast } from '@/hooks/use-toast'

export function Toaster() {
  const { toasts } = useToast()
  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="rounded bg-bg-floating px-4 py-2 text-sm text-text-normal shadow-lg animate-in fade-in slide-in-from-bottom-2"
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}
