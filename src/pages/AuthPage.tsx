import { ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Avatar } from '../components/Avatar'
import { useAuth } from '../context/Auth'
import { ApiError, api } from '../lib/api'
import { Link, useRouter } from '../lib/router'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const PANEL_COPY = {
  signin: {
    quote: 'A notebook is not a place to store answers. It is a place to notice the questions you keep returning to.',
    story: 'The quiet craft of keeping a notebook',
  },
  join: {
    quote: 'Write for the version of you who will read it in five years. The rest takes care of itself.',
    story: 'The quiet craft of keeping a notebook',
  },
} as const

export function AuthPage({ mode }: { mode: 'signin' | 'join' }) {
  const { user, loading, setUser } = useAuth()
  const { search, navigate } = useRouter()

  const rawNext = new URLSearchParams(search).get('next') ?? ''
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/'
  const nextSuffix = next !== '/' ? `?next=${encodeURIComponent(next)}` : ''
  const isJoin = mode === 'join'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)

  useEffect(() => {
    document.title = isJoin ? 'Join Margin' : 'Sign in — Margin'
  }, [isJoin])

  useEffect(() => {
    if (!loading && user) navigate(next)
  }, [loading, user, next, navigate])

  const clearError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((current) => {
        const updated = { ...current }
        delete updated[field]
        return updated
      })
    }
    if (formError) setFormError('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting || demoLoading) return

    const errors: Record<string, string> = {}
    if (isJoin && name.trim().length < 2) errors.name = 'Enter your name (at least 2 characters).'
    if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address.'
    if (!password) errors.password = 'Enter your password.'
    else if (isJoin && password.length < 8) errors.password = 'Use at least 8 characters for your password.'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    setFormError('')
    setFieldErrors({})
    try {
      if (isJoin) {
        const result = await api.register({ name: name.trim(), email: email.trim(), password })
        setUser(result.user)
      } else {
        const result = await api.login({ email: email.trim(), password })
        setUser(result.user)
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.field) setFieldErrors({ [error.field]: error.message })
        else setFormError(error.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const useDemoAccount = async () => {
    if (demoLoading || submitting) return
    setDemoLoading(true)
    setFormError('')
    setFieldErrors({})
    try {
      const result = await api.login({ email: 'demo@margin.blog', password: 'demo1234' })
      setUser(result.user)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not open the demo account.')
    } finally {
      setDemoLoading(false)
    }
  }

  if (loading || user) {
    return (
      <section className="wrap flex min-h-[62vh] items-center justify-center py-20">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
          {user ? 'Opening your reading room…' : 'Checking your session…'}
        </div>
      </section>
    )
  }

  const panel = PANEL_COPY[mode]

  return (
    <section className="wrap max-w-6xl py-8 lg:py-12">
      <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-stretch lg:gap-0">
        <div className="flex flex-col justify-center px-0 py-4 sm:px-6 lg:py-10 lg:pl-8 lg:pr-16">
          <span className="eyebrow">{isJoin ? 'Join the circle' : 'Welcome back'}</span>
          <h1 className="mt-5 max-w-lg text-balance font-serif text-[48px] leading-[0.95] tracking-[-0.02em] text-ink sm:text-[58px]">
            {isJoin ? (
              <>
                Make a little room for <em className="text-accent">your words.</em>
              </>
            ) : (
              <>
                Good to see you <em className="text-accent">again.</em>
              </>
            )}
          </h1>
          <p className="mt-6 max-w-md text-[15.5px] leading-7 text-ink-2">
            {isJoin
              ? 'Create a free account to publish stories, join conversations, and keep all your writing in one calm place.'
              : 'Sign in to pick up where you left off: reading, writing, and talking it over.'}
          </p>

          {!isJoin && (
            <div className="mt-7 flex flex-col gap-3 rounded-[20px] border border-line bg-white/45 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Sparkles className="size-3.5 text-accent" />
                  Just having a look?
                </p>
                <p className="mt-1 text-xs leading-5 text-muted">Use the demo account. You can write, edit, and comment.</p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm shrink-0"
                onClick={() => void useDemoAccount()}
                disabled={demoLoading || submitting}
              >
                {demoLoading ? 'Signing in…' : 'Try the demo'}
              </button>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#e3b8ad] bg-[#f9e8e3] px-4 py-3 text-sm text-[#8e2f20]"
            >
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-current" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={submit} noValidate className="mt-7 space-y-5">
            {isJoin && (
              <div>
                <label htmlFor="auth-name" className="field-label">
                  Your name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    clearError('name')
                  }}
                  placeholder="Ada Lovelace"
                  autoComplete="name"
                  autoFocus
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                  className="field"
                />
                {fieldErrors.name && (
                  <p id="auth-name-error" className="field-error">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="field-label">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  clearError('email')
                }}
                placeholder="you@example.com"
                autoComplete="email"
                inputMode="email"
                autoFocus={!isJoin}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                className="field"
              />
              {fieldErrors.email && (
                <p id="auth-email-error" className="field-error">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="auth-password" className="field-label !mb-0">
                  Password
                </label>
                {isJoin && <span className="text-xs text-muted">At least 8 characters</span>}
              </div>
              <div className="relative mt-2">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    clearError('password')
                  }}
                  placeholder={isJoin ? 'Choose a password' : 'Enter your password'}
                  autoComplete={isJoin ? 'new-password' : 'current-password'}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                  className="field !pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-paper-2 hover:text-ink"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="auth-password-error" className="field-error">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn-accent btn-lg !mt-7 w-full" disabled={submitting || demoLoading}>
              {submitting
                ? isJoin
                  ? 'Creating your account…'
                  : 'Signing you in…'
                : isJoin
                  ? 'Create my account'
                  : 'Sign in'}
              {!submitting && <ArrowRight />}
            </button>
          </form>

          <p className="mt-6 text-sm text-ink-2">
            {isJoin ? 'Already have an account?' : 'New to Margin?'}{' '}
            <Link to={`${isJoin ? '/signin' : '/join'}${nextSuffix}`} className="text-link">
              {isJoin ? 'Sign in instead' : 'Create an account'}
              <ArrowRight className="size-3.5" />
            </Link>
          </p>

          <p className="mt-7 max-w-md text-xs leading-5 text-muted">
            {isJoin
              ? 'We will never share your email. In return, we ask for kind, thoughtful conversation.'
              : 'Your email and password are only used to sign you in to Margin.'}
          </p>
        </div>

        <aside className="relative hidden min-h-[620px] overflow-hidden rounded-[32px] bg-night p-10 text-paper lg:flex lg:flex-col lg:justify-between">
          <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full border border-white/10" />
          <div aria-hidden className="absolute -right-12 -top-12 size-52 rounded-full bg-accent/85 blur-[2px]" />
          <div aria-hidden className="absolute -bottom-24 -left-20 size-72 rounded-full bg-sage/35 blur-3xl" />
          <div aria-hidden className="absolute right-10 top-10 font-serif text-[150px] leading-none text-white/[0.07]">
            “
          </div>

          <div className="relative">
            <span className="eyebrow text-butter">From the margins</span>
            <blockquote className="mt-5 text-balance font-serif text-[34px] leading-[1.08] tracking-[-0.01em] text-paper">
              {panel.quote}
            </blockquote>
            <div className="mt-6 flex items-center gap-3">
              <Avatar name="Maya Chen" id="u_maya" size="md" className="ring-2 ring-white/10" />
              <div>
                <p className="text-sm font-semibold text-paper">Maya Chen</p>
                <p className="text-xs text-paper/50">“{panel.story}”</p>
              </div>
            </div>
          </div>

          <div className="relative mt-10 flex justify-center pb-1">
            <div className="absolute bottom-5 left-1/2 h-[88%] w-[82%] -translate-x-[46%] rotate-[-5deg] rounded-[24px] border border-white/10 bg-white/[0.06]" />
            <div className="relative w-[88%] rotate-[2.5deg] overflow-hidden rounded-[22px] border border-white/15 shadow-[0_30px_60px_-25px_rgb(0_0_0/0.7)]">
              <img src="/covers/notebook.svg" alt="" className="aspect-[16/10] w-full object-cover" />
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}
