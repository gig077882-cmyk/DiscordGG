import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { useAuth } from '@/context/auth-context'
import { cn } from '@/lib/utils'

function DiscordLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  )
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [month, setMonth] = useState('')
  const [day, setDay] = useState('')
  const [year, setYear] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const next: Record<string, string> = {}
    if (!email.trim()) next.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Please enter a valid email.'

    if (!username.trim()) next.username = 'Username is required.'
    else if (username.length < 2) next.username = 'Username must be at least 2 characters.'

    if (!password) next.password = 'Password is required.'
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.'

    if (!month || !day || !year) next.dob = 'Please enter a complete date of birth.'

    if (!agreed) next.agreed = 'You must agree to the Terms of Service and Privacy Policy.'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched({ email: true, username: true, password: true, dob: true, agreed: true })
    if (!validate()) return
    setLoading(true)
    try {
      await register({ email, username, password })
      navigate('/')
    } catch (err) {
      setErrors((prev) => ({ ...prev, form: err instanceof Error ? err.message : 'Registration failed' }))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-bg-primary px-4 py-12 font-auth">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.07]">
        <DiscordLogo className="h-[520px] w-[720px] text-white" />
      </div>

      <div className="animate-card-in relative z-10 w-full max-w-[480px] rounded-md bg-white px-8 py-10 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <DiscordLogo className="mb-6 h-8 w-8 text-brand" />
          <h1 className="mb-2 text-2xl font-bold text-[#060607]">Create an account</h1>
          <p className="mb-8 text-sm text-[#4f5660]">Join over 150 million people using Discord today.</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wide text-[#060607]">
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
              className="mt-2 h-11 rounded-md border-[#E3E5E8] bg-white text-base text-[#060607] placeholder:text-[#949BA4] focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
            {touched.email && errors.email && (
              <p className="mt-1.5 text-xs font-medium text-danger">{errors.email}</p>
            )}
          </div>

          <div>
            <Label htmlFor="displayName" className="text-xs font-semibold uppercase tracking-wide text-[#060607]">
              Display Name
            </Label>
            <Input
              id="displayName"
              type="text"
              placeholder="What should everyone call you?"
              className="mt-2 h-11 rounded-md border-[#E3E5E8] bg-white text-base text-[#060607] placeholder:text-[#949BA4] focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
          </div>

          <div>
            <Label htmlFor="username" className="text-xs font-semibold uppercase tracking-wide text-[#060607]">
              Username <span className="text-danger">*</span>
            </Label>
            <Input
              id="username"
              type="text"
              value={username}
              placeholder="Pick a username"
              onChange={(e) => {
                setUsername(e.target.value)
                if (touched.username) validate()
              }}
              onBlur={() => {
                setTouched((t) => ({ ...t, username: true }))
                validate()
              }}
              aria-invalid={touched.username && !!errors.username}
              className={cn(
                'mt-2 h-11 rounded-md bg-white text-base text-[#060607] placeholder:text-[#949BA4] focus:border-brand focus:ring-2 focus:ring-brand/30',
                touched.username && errors.username ? 'border-danger' : 'border-[#E3E5E8]'
              )}
            />
            {touched.username && errors.username && (
              <p className="mt-1.5 text-xs font-medium text-danger">{errors.username}</p>
            )}
          </div>

          <div>
            <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wide text-[#060607]">
              Password <span className="text-danger">*</span>
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Set a strong password"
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
              className="mt-2 h-11 rounded-md border-[#E3E5E8] bg-white text-base text-[#060607] placeholder:text-[#949BA4] focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
            {touched.password && errors.password && (
              <p className="mt-1.5 text-xs font-medium text-danger">{errors.password}</p>
            )}
          </div>

          <div>
            <Label className="text-xs font-semibold uppercase tracking-wide text-[#060607]">
              Date of Birth <span className="text-danger">*</span>
            </Label>
            <div className="mt-2 grid grid-cols-3 gap-3">
              <select
                value={month}
                onChange={(e) => {
                  setMonth(e.target.value)
                  if (touched.dob) validate()
                }}
                onBlur={() => {
                  setTouched((t) => ({ ...t, dob: true }))
                  validate()
                }}
                className="h-11 rounded-md border border-[#E3E5E8] bg-white px-3 text-sm text-[#060607] outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
              >
                <option value="" disabled>Month</option>
                <option>January</option>
                <option>February</option>
                <option>March</option>
                <option>April</option>
                <option>May</option>
                <option>June</option>
                <option>July</option>
                <option>August</option>
                <option>September</option>
                <option>October</option>
                <option>November</option>
                <option>December</option>
              </select>
              <select
                value={day}
                onChange={(e) => {
                  setDay(e.target.value)
                  if (touched.dob) validate()
                }}
                onBlur={() => {
                  setTouched((t) => ({ ...t, dob: true }))
                  validate()
                }}
                className="h-11 rounded-md border border-[#E3E5E8] bg-white px-3 text-sm text-[#060607] outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
              >
                <option value="" disabled>Day</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i + 1}>{i + 1}</option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => {
                  setYear(e.target.value)
                  if (touched.dob) validate()
                }}
                onBlur={() => {
                  setTouched((t) => ({ ...t, dob: true }))
                  validate()
                }}
                className="h-11 rounded-md border border-[#E3E5E8] bg-white px-3 text-sm text-[#060607] outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
              >
                <option value="" disabled>Year</option>
                {Array.from({ length: 45 }, (_, i) => (
                  <option key={2024 - i}>{2024 - i}</option>
                ))}
              </select>
            </div>
            {touched.dob && errors.dob && (
              <p className="mt-1.5 text-xs font-medium text-danger">{errors.dob}</p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <Checkbox
              checked={agreed}
              onCheckedChange={(v: boolean | 'indeterminate') => {
                setAgreed(v === true)
                if (touched.agreed) validate()
              }}
              onBlur={() => {
                setTouched((t) => ({ ...t, agreed: true }))
                validate()
              }}
            />
            <span className="text-xs leading-relaxed text-[#4f5660]">
              I have read and agree to Discord's{' '}
              <Link to="#" className="text-brand hover:underline">Terms of Service</Link> and{' '}
              <Link to="#" className="text-brand hover:underline">Privacy Policy</Link>.
            </span>
          </label>
          {touched.agreed && errors.agreed && (
            <p className="-mt-3 text-xs font-medium text-danger">{errors.agreed}</p>
          )}

          <label className="flex cursor-pointer items-start gap-3">
            <Checkbox />
            <span className="text-xs leading-relaxed text-[#4f5660]">
              (Optional) It's okay to send me emails with Discord updates, tips, and offers. You can opt out at any time.
            </span>
          </label>

          {touched.email && errors.form && (
            <p className="text-xs font-medium text-danger">{errors.form}</p>
          )}

          <div className="space-y-2">
            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-md bg-brand text-base font-medium text-white hover:bg-brand-hover disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Continue'}
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-sm text-brand hover:underline">
                Already have an account?
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
