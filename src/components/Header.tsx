import { ChevronDown, LogOut, Menu, PenLine, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Avatar } from './Avatar'
import { Logo } from './Logo'
import { useAuth } from '../context/Auth'
import { Link, useRouter } from '../lib/router'

export function Header() {
  const { user, loading, logout } = useAuth()
  const { pathname, search, navigate } = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const params = new URLSearchParams(search)
  const isMine = pathname === '/' && params.get('mine') === '1'
  const writeHref = user ? '/write' : '/signin?next=%2Fwrite'

  useEffect(() => {
    setMenuOpen(false)
    setMobileOpen(false)
  }, [pathname, search])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const handleLogout = async () => {
    await logout()
    setMenuOpen(false)
    setMobileOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/88 backdrop-blur-xl">
      <div className="wrap flex h-[72px] items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <Link
            to="/"
            className="nav-link"
            aria-current={pathname === '/' && !isMine ? 'page' : undefined}
          >
            Discover
          </Link>
          {user && (
            <Link to="/?mine=1" className="nav-link" aria-current={isMine ? 'page' : undefined}>
              My stories
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="skeleton h-9 w-28 rounded-full" aria-hidden />
          ) : user ? (
            <>
              <Link to={writeHref} className="btn btn-dark btn-sm hidden sm:inline-flex">
                <PenLine />
                Write
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  className="flex h-10 items-center gap-2 rounded-full border border-line bg-paper/70 py-1 pl-1 pr-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/70"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <Avatar name={user.name} id={user.id} size="sm" />
                  <span className="hidden max-w-28 truncate lg:inline">{user.name.split(' ')[0]}</span>
                  <ChevronDown
                    className={`size-3.5 text-muted transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="paper-card absolute right-0 top-[calc(100%+0.6rem)] w-64 animate-pop p-2"
                  >
                    <div className="border-b border-line px-3 pb-3 pt-2">
                      <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <div className="py-1.5">
                      <Link
                        to="/?mine=1"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-2 no-underline transition-colors hover:bg-paper-2 hover:text-ink"
                      >
                        <PenLine className="size-4" />
                        My stories
                      </Link>
                      <Link
                        to="/write"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-2 no-underline transition-colors hover:bg-paper-2 hover:text-ink"
                      >
                        <span className="grid size-4 place-items-center text-base leading-none">+</span>
                        New story
                      </Link>
                    </div>
                    <div className="border-t border-line pt-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-ink-2 transition-colors hover:bg-paper-2 hover:text-accent"
                      >
                        <LogOut className="size-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/signin"
                className="nav-link hidden sm:inline-flex"
                aria-current={pathname === '/signin' ? 'page' : undefined}
              >
                Sign in
              </Link>
              <Link to="/join" className="btn btn-dark btn-sm hidden sm:inline-flex">
                Join Margin
              </Link>
            </>
          )}

          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-line bg-paper/70 text-ink md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade border-t border-line bg-paper px-5 pb-5 pt-3 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            <Link
              to="/"
              className="rounded-xl px-3 py-3 text-[15px] font-medium text-ink no-underline hover:bg-paper-2"
              aria-current={pathname === '/' && !isMine ? 'page' : undefined}
            >
              Discover
            </Link>
            {user && (
              <Link
                to="/?mine=1"
                className="rounded-xl px-3 py-3 text-[15px] font-medium text-ink no-underline hover:bg-paper-2"
                aria-current={isMine ? 'page' : undefined}
              >
                My stories
              </Link>
            )}
            <Link
              to={writeHref}
              className="rounded-xl px-3 py-3 text-[15px] font-medium text-ink no-underline hover:bg-paper-2"
            >
              Write a story
            </Link>
          </nav>
          <div className="mt-3 border-t border-line pt-4">
            {loading ? null : user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={user.name} id={user.id} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                </div>
                <button type="button" className="btn btn-soft btn-sm" onClick={() => void handleLogout()}>
                  <LogOut />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/signin" className="btn btn-outline">
                  Sign in
                </Link>
                <Link to="/join" className="btn btn-dark">
                  Join Margin
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
