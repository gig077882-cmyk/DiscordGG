import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [code, setCode] = useState<string[]>(Array(6).fill(''))
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    const next = [...code]
    next[index] = value.slice(-1)
    setCode(next)
    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  return (
    <div className="font-auth fixed inset-0 z-50 flex flex-wrap items-center justify-center gap-8 overflow-auto bg-black/70 p-6">
      <div
        className="relative flex w-full max-w-[440px] flex-col items-center rounded bg-bg-floating p-8 text-center shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-title"
      >
        <button
          type="button"
          className="absolute right-4 top-4 text-interactive-normal hover:text-white"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand/10">
          <Mail className="h-8 w-8 text-brand" />
        </div>

        <h2 id="verify-title" className="mb-2 text-2xl font-semibold text-white">
          Verify your email
        </h2>
        <p className="mb-6 text-sm leading-relaxed text-text-muted">
          We sent a verification code to <span className="text-white">{user?.email ?? 'your email'}</span>. Enter it below to continue.
        </p>

        <form
          className="flex w-full flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (code.every((d) => d)) navigate('/')
          }}
        >
          <div className="flex justify-center gap-2" role="group" aria-label="Verification code">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={(el) => { inputsRef.current[index] = el }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                aria-label={`Digit ${index + 1}`}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="h-14 w-11 rounded-[3px] bg-bg-tertiary text-center text-xl font-semibold text-white outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-bg-floating"
              />
            ))}
          </div>

          <button type="button" className="self-center text-sm text-text-link hover:underline">
            Resend code
          </button>
          <Button
            type="submit"
            className="h-11 w-full rounded-[3px] bg-brand font-medium text-white hover:bg-brand-hover"
          >
            Verify
          </Button>
        </form>
      </div>
    </div>
  )
}
