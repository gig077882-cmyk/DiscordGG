import { useState, useRef } from 'react'
import { PlusCircle, ImageIcon, Smile, X } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { api, API_URL } from '@/lib/api'

interface ComposerProps {
  channelName?: string
  onSend?: (text: string, attachment?: string) => void
}

const emojiList = ['😀', '😂', '😍', '😔', '😠', '😲', '😎', '😭', '😁', '😉']

export function Composer({ channelName = 'general', onSend }: ComposerProps) {
  const [text, setText] = useState('')
  const [attachment, setAttachment] = useState<{ url: string; name: string; type: string } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() && !attachment) return
    onSend?.(text.trim(), attachment?.url)
    setText('')
    setAttachment(null)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const data = await api('/upload', { method: 'POST', body: formData })
      setAttachment(data)
    } catch (err) {
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-4 pb-6">
      <div className="relative flex min-h-[44px] flex-col gap-2 rounded-xl bg-composer-bg px-4 py-[10px] transition-shadow focus-within:shadow-sm">
        {attachment && (
          <div className="flex items-center gap-2 rounded bg-bg-tertiary p-2">
            {attachment.type.startsWith('image/') ? (
              <img src={`${API_URL}${attachment.url}`} alt="" className="h-10 w-10 rounded object-cover" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded bg-bg-secondary text-text-muted">
                📎
              </div>
            )}
            <span className="flex-1 truncate text-sm text-text-normal">{attachment.name}</span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="flex h-6 w-6 items-center justify-center rounded text-text-muted hover:text-text-normal"
              aria-label="Remove attachment"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" className="hidden" onChange={handleFileChange} />
          <ComposerButton icon={PlusCircle} label="Add an attachment" onClick={() => fileRef.current?.click()} />

          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={uploading ? 'Uploading...' : `Message #${channelName}`}
            disabled={uploading}
            className="h-6 flex-1 bg-transparent text-base text-text-normal placeholder:text-text-muted focus:outline-none disabled:opacity-50"
          />

          <div className="flex items-center gap-1 text-interactive-normal">
            <ComposerButton icon={ImageIcon} label="Upload an image or video" onClick={() => fileRef.current?.click()} />
            <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
              <PopoverTrigger asChild>
                <ComposerButton icon={Smile} label="Open emoji picker" />
              </PopoverTrigger>
              <PopoverContent side="top" align="end" className="w-auto border-none bg-bg-floating p-2">
                <div className="grid grid-cols-5 gap-1">
                  {emojiList.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setText((prev) => prev + emoji)
                        setEmojiOpen(false)
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded text-lg hover:bg-bg-modifier-hover"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>
    </form>
  )
}

function ComposerButton({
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
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-interactive-normal transition-colors hover:bg-bg-modifier-hover hover:text-interactive-hover"
        >
          <Icon className="h-6 w-6" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="border-none bg-bg-floating text-text-normal">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
