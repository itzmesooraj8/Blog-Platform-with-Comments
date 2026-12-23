import { ArrowUpRight } from 'lucide-react'

import { Logo } from './Logo'
import { useAuth } from '../context/Auth'
import { Link } from '../lib/router'

const TOPICS = ['Writing', 'Engineering', 'Culture', 'Life', 'Books']

export function Footer() {
  const { user } = useAuth()
  const year = new Date().getFullYear()

  return (
    <footer className="mt-24 bg-night text-paper">
      <div className="wrap pt-16 md:pt-20">
        <div className="grid items-end gap-8 border-b border-white/10 pb-14 md:grid-cols-[1.2fr_0.8fr] md:pb-16">
          <div>
            <span className="eyebrow text-butter">Your turn</span>
            <h2 className="mt-4 max-w-xl text-balance font-serif text-[42px] leading-[0.98] tracking-[-0.015em] sm:text-[56px]">
              Have something <em className="text-butter">worth saying?</em>
            </h2>
          </div>
          <div className="md:pb-1">
            <p className="max-w-sm text-[15px] leading-7 text-paper/65">
              Start with one honest paragraph. Publish it. See who answers. Your first story is one blank page away.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to={user ? '/write' : '/join'} className="btn btn-accent btn-lg">
                Start writing
                <ArrowUpRight />
              </Link>
              {!user && (
                <Link to="/signin" className="btn btn-ghost-light btn-lg">
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-10 py-12 md:grid-cols-[1.4fr_0.8fr_0.8fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-6 text-paper/55">
              A calm place to publish stories, share ideas, and talk them over with curious readers.
            </p>
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-paper/40">Explore</h3>
            <ul className="mt-4 space-y-3 text-sm text-paper/70">
              <li>
                <Link to="/" className="no-underline transition-colors hover:text-paper">
                  Discover stories
                </Link>
              </li>
              {user && (
                <li>
                  <Link to="/?mine=1" className="no-underline transition-colors hover:text-paper">
                    My stories
                  </Link>
                </li>
              )}
              <li>
                <Link to={user ? '/write' : '/signin?next=%2Fwrite'} className="no-underline transition-colors hover:text-paper">
                  Write a story
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-paper/40">Topics</h3>
            <ul className="mt-4 space-y-3 text-sm text-paper/70">
              {TOPICS.map((topic) => (
                <li key={topic}>
                  <Link
                    to={`/?tag=${encodeURIComponent(topic)}`}
                    className="no-underline transition-colors hover:text-paper"
                  >
                    {topic}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 py-7 text-[12.5px] text-paper/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Margin. A quiet place for loud ideas.</p>
          <p>Written by people, read by people.</p>
        </div>
      </div>
    </footer>
  )
}
