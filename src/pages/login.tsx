import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/auth-context'
import { ScanLine } from 'lucide-react'

function DiscordLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const next: { email?: string; password?: string } = {}
    if (!email.trim()) {
      next.email = 'Email is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Please enter a valid email.'
    }
    if (!password) {
      next.password = 'Password is required.'
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.'
    }
    setErrors((prev) => ({ ...prev, ...next }))
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched({ email: true, password: true })
    if (!validate()) return
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setErrors((prev) => ({ ...prev, form: err instanceof Error ? err.message : 'Login failed' }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-bg-primary p-6 font-auth">
      <div className="grid w-full max-w-[1280px] grid-cols-1 items-center gap-16 lg:grid-cols-[1fr_auto]">
        <div className="hidden flex-col items-start justify-center lg:flex">
          <h2 className="mb-4 text-4xl font-bold tracking-tight text-text-normal">Welcome to your place</h2>
          <p className="mb-10 max-w-md text-lg leading-relaxed text-text-muted">
            Hang out with friends, communities, and the worlds you love.
          </p>
          <div className="flex items-center gap-6 opacity-80">
            <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-brand/20 text-brand">
              <DiscordLogo className="h-20 w-20" />
            </div>
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-status-online/20 text-status-online">
              <span className="text-5xl font-bold">+</span>
            </div>
            <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-mention-text/20 text-mention-text">
              <span className="text-4xl font-bold">@</span>
            </div>
          </div>
        </div>

        <div className="animate-card-in flex w-full max-w-[720px] flex-col overflow-hidden rounded-sm bg-white shadow-[0_2px_10px_rgba(0,0,0,0.2)] md:flex-row">
          <div className="w-full p-10 md:w-[416px]">
            <div className="mb-6 flex justify-center">
              <DiscordLogo className="h-10 w-10 text-brand" />
            </div>
            <h1 className="mb-2 text-center text-2xl font-bold text-[#060607]">Welcome back!</h1>
            <p className="mb-8 text-center text-sm text-[#4F5660]">We're so excited to see you again!</p>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-[#4F5660]">
                  Email <span className="text-danger">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (touched.email) validate()
                  }}
                  onBlur={() => {
                    setTouched((t) => ({ ...t, email: true }))
                    validate()
                  }}
                  aria-invalid={touched.email && !!errors.email}
                  className="mt-2 h-10 rounded-sm border-transparent bg-[#E3E5E8] px-3 text-sm text-[#060607] placeholder:text-[#6A7480] focus:border-brand focus:bg-white"
                />
                {touched.email && errors.email && (
                  <p className="mt-1.5 text-xs font-medium text-danger">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-[#4F5660]">
                    Password <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (touched.password) validate()
                    }}
                    onBlur={() => {
                      setTouched((t) => ({ ...t, password: true }))
                      validate()
                    }}
                    aria-invalid={touched.password && !!errors.password}
                    className="mt-2 h-10 rounded-sm border-transparent bg-[#E3E5E8] px-3 text-sm text-[#060607] placeholder:text-[#6A7480] focus:border-brand focus:bg-white"
                  />
                  {touched.password && errors.password && (
                    <p className="mt-1.5 text-xs font-medium text-danger">{errors.password}</p>
                  )}
                </div>
                <div className="text-left">
                  <Link to="#" className="text-sm font-medium text-[#0068E0] hover:underline">
                    Forgot your password?
                  </Link>
                </div>
              </div>

              {touched.email && errors.form && (
                <p className="text-xs font-medium text-danger">{errors.form}</p>
              )}
              <Button
                type="submit"
                disabled={loading}
                className="h-11 w-full rounded-sm bg-brand text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {loading ? 'Logging in...' : 'Log In'}
              </Button>

              <p className="pt-1 text-center text-sm text-[#4F5660]">
                Need an account?{' '}
                <Link to="/register" className="font-medium text-[#0068E0] hover:underline">
                  Register
                </Link>
              </p>
            </form>
          </div>

          <div className="flex w-full flex-col items-center justify-center border-t border-[#E3E5E8] bg-[#F2F3F5] p-8 text-center md:w-[300px] md:border-t-0 md:border-l">
            <div className="mb-5 rounded-sm border border-[#E3E5E8] bg-white p-4 shadow-sm">
              <ScanLine className="h-36 w-36 text-[#060607]" strokeWidth={1} />
            </div>
            <h3 className="mb-2 text-base font-semibold text-[#060607]">Log in with QR code</h3>
            <p className="text-xs leading-relaxed text-[#4F5660]">
              Scan this with the <strong className="text-[#060607]">Discord mobile app</strong> to log in instantly.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
