import { ArrowLeft, Compass } from 'lucide-react'
import { useEffect } from 'react'

import { Link } from '../lib/router'

export function NotFound() {
  useEffect(() => {
    document.title = 'Page not found — Margin'
  }, [])

  return (
    <section className="wrap flex min-h-[58vh] flex-col items-center justify-center py-20 text-center">
      <span className="eyebrow">404 · Off the page</span>
      <p className="mt-6 font-serif text-[110px] leading-none tracking-[-0.04em] text-ink sm:text-[150px]">
        Lost<span className="text-accent">.</span>
      </p>
      <h1 className="mt-4 max-w-xl text-balance font-serif text-[38px] leading-[1.02] tracking-[-0.015em] sm:text-[48px]">
        This page wandered off the margin.
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-7 text-ink-2">
        The link may be old, or the address may have a typo. The reading room is right where you left it.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-dark">
          <ArrowLeft />
          Back to all stories
        </Link>
        <Link to="/write" className="btn btn-outline">
          <Compass />
          Start a story
        </Link>
      </div>
    </section>
  )
}
