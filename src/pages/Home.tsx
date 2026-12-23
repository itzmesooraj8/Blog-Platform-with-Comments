import { ArrowRight, ArrowUpRight, BookOpen, PenLine, RefreshCw, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { Avatar } from '../components/Avatar'
import { PostCard } from '../components/PostCard'
import { PostCover } from '../components/PostCover'
import { useAuth } from '../context/Auth'
import { api } from '../lib/api'
import { formatDate, pluralize } from '../lib/format'
import { Link, useRouter } from '../lib/router'
import type { Post, TagCount } from '../lib/types'

function scrollToStories() {
  window.setTimeout(() => {
    document.getElementById('stories')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 80)
}

function SkeletonCard() {
  return (
    <div aria-hidden>
      <div className="skeleton aspect-[16/10] rounded-[22px]" />
      <div className="mt-5 flex items-center gap-2">
        <div className="skeleton size-6 rounded-full" />
        <div className="skeleton h-3 w-36 rounded-full" />
      </div>
      <div className="skeleton mt-4 h-7 w-11/12 rounded-lg" />
      <div className="skeleton mt-2 h-7 w-3/5 rounded-lg" />
      <div className="skeleton mt-4 h-3.5 w-full rounded-full" />
      <div className="skeleton mt-2 h-3.5 w-4/5 rounded-full" />
    </div>
  )
}

export function Home() {
  const { search, navigate } = useRouter()
  const { user, loading: authLoading } = useAuth()

  const params = new URLSearchParams(search)
  const mine = params.get('mine') === '1'
  const q = (params.get('q') ?? '').trim()
  const tag = (params.get('tag') ?? '').trim()

  const [queryInput, setQueryInput] = useState(q)
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [tags, setTags] = useState<TagCount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    setQueryInput(q)
  }, [q])

  useEffect(() => {
    document.title = mine
      ? 'My stories — Margin'
      : q || tag
        ? 'Discover stories — Margin'
        : 'Margin — A home for thoughtful writing'
  }, [mine, q, tag])

  useEffect(() => {
    let active = true
    api
      .getTags()
      .then((result) => {
        if (active) setTags(result.tags)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [reloadKey])

  useEffect(() => {
    if (mine && authLoading) return
    if (mine && !user) {
      setPosts([])
      setLoading(false)
      setError('')
      return
    }

    let active = true
    setLoading(true)
    setError('')
    api
      .getPosts({ q: q || undefined, tag: tag || undefined, mine: mine || undefined })
      .then((result) => {
        if (active) setPosts(result.posts)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Could not load stories.')
        setPosts(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [q, tag, mine, user, authLoading, reloadKey])

  const buildUrl = (next: { q?: string; tag?: string; mine?: boolean }) => {
    const nextParams = new URLSearchParams()
    const nextMine = next.mine ?? mine
    const nextQ = next.q ?? q
    const nextTag = next.tag ?? tag
    if (nextMine) nextParams.set('mine', '1')
    if (nextQ) nextParams.set('q', nextQ)
    if (nextTag) nextParams.set('tag', nextTag)
    const suffix = nextParams.toString()
    return suffix ? `/?${suffix}` : '/'
  }

  const selectTag = (nextTag: string) => {
    navigate(buildUrl({ tag: nextTag }))
    scrollToStories()
  }

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    navigate(buildUrl({ q: queryInput.trim() }))
    if (mine) scrollToStories()
  }

  const clearSearch = () => {
    setQueryInput('')
    navigate(buildUrl({ q: '' }))
  }

  const showHero = !mine && !q && !tag
  const featured = showHero && posts && posts.length > 0 ? posts[0] : null
  const feed = featured ? (posts ?? []).slice(1) : (posts ?? [])

  const authors = useMemo(() => {
    const unique = new Map<string, { id: string; name: string }>()
    for (const post of posts ?? []) unique.set(post.author.id, post.author)
    return Array.from(unique.values())
  }, [posts])

  const sortedTags = useMemo(() => [...tags].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)), [tags])
  const pillTags = useMemo(() => {
    const list = sortedTags.slice(0, 7)
    if (tag && !list.some((item) => item.tag.toLowerCase() === tag.toLowerCase())) {
      list.push({ tag, count: 0 })
    }
    return list
  }, [sortedTags, tag])

  const isTagActive = (value: string) => value.toLowerCase() === tag.toLowerCase()
  const isSearching = Boolean(q || tag)
  const waitingForAuth = mine && !authLoading && !user

  const sectionTitle = mine ? 'Your stories' : q ? `Looking for “${q}”` : tag ? `On ${tag}` : 'Fresh off the desk'
  const sectionEyebrow = mine ? 'Your desk' : isSearching ? 'In the archive' : 'The reading room'
  const sectionCopy = waitingForAuth
    ? 'Sign in to see everything you have published.'
    : loading
      ? 'Gathering stories…'
      : `${pluralize(posts?.length ?? 0, 'story', 'stories')}${
          q ? ` matching “${q}”` : ''
        }${tag ? `${q ? ' and' : ''} tagged ${tag}` : ''}${mine ? ', all yours' : ''}.`

  return (
    <>
      {showHero && (
        <section className="relative overflow-hidden">
          <div className="wrap grid gap-14 pb-16 pt-12 md:pb-24 md:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-14">
            <div className="relative z-10 animate-rise">
              <span className="eyebrow">A home for thoughtful writing</span>
              <h1 className="mt-5 text-balance font-serif text-[52px] leading-[0.94] tracking-[-0.02em] text-ink sm:text-[68px] lg:text-[76px]">
                Write it down.
                <br />
                Let it find{' '}
                <em className="relative inline-block whitespace-nowrap text-accent">
                  its people.
                  <svg
                    aria-hidden
                    viewBox="0 0 240 14"
                    preserveAspectRatio="none"
                    className="absolute -bottom-1 left-0 h-3 w-full text-accent/55 sm:-bottom-2"
                  >
                    <path
                      d="M4 9C52 2 130 1 236 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </em>
              </h1>
              <p className="mt-7 max-w-lg text-[16px] leading-[1.75] text-ink-2 sm:text-[17px]">
                Margin is a calm place to publish what you think, read what moves you, and talk it over with people
                who take words seriously.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={user ? '/write' : '/join'} className="btn btn-accent btn-lg">
                  <PenLine />
                  Start writing
                  <ArrowRight />
                </Link>
                <button type="button" className="btn btn-outline btn-lg" onClick={scrollToStories}>
                  <BookOpen />
                  Explore stories
                </button>
              </div>

              <div className="mt-10 flex items-center gap-4">
                <div className="flex -space-x-2.5">
                  {(authors.length ? authors.slice(0, 5) : [{ id: 'u_maya', name: 'Maya Chen' }]).map((author) => (
                    <Avatar
                      key={author.id}
                      name={author.name}
                      id={author.id}
                      size="md"
                      className="ring-2 ring-paper"
                    />
                  ))}
                </div>
                <p className="max-w-[220px] text-[13px] leading-5 text-muted">
                  {authors.length > 0
                    ? `Stories from ${authors.length} ${authors.length === 1 ? 'writer' : 'writers'}, plus you.`
                    : 'A growing circle of writers and curious readers.'}
                </p>
              </div>
            </div>

            <div className="relative animate-rise [animation-delay:120ms]">
              <div
                aria-hidden
                className="absolute -bottom-5 -right-3 hidden h-full w-full rotate-[2.5deg] rounded-[32px] border border-line bg-paper-2 sm:block"
              />
              <div
                aria-hidden
                className="absolute -left-5 -top-5 size-24 rounded-full bg-butter/60 blur-2xl"
              />

              {featured ? (
                <Link
                  to={`/posts/${featured.id}`}
                  className="paper-card group relative block overflow-hidden p-3 no-underline transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-paper-2">
                    <PostCover
                      post={featured}
                      eager
                      className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                    <span className="chip absolute left-4 top-4 bg-night/85 text-paper backdrop-blur-sm">
                      Latest story
                    </span>
                    {featured.tags[0] && (
                      <span className="chip absolute right-4 top-4 bg-paper/95 text-ink backdrop-blur-sm">
                        {featured.tags[0]}
                      </span>
                    )}
                  </div>
                  <div className="px-3 pb-4 pt-5 sm:px-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <Avatar name={featured.author.name} id={featured.author.id} size="xs" />
                      <span className="font-medium text-ink-2">{featured.author.name}</span>
                      <span aria-hidden>·</span>
                      <span>{formatDate(featured.createdAt)}</span>
                      <span aria-hidden>·</span>
                      <span>{featured.readingMinutes} min read</span>
                    </div>
                    <h2 className="mt-3 text-balance font-serif text-[32px] leading-[1.02] tracking-[-0.015em] text-ink transition-colors group-hover:text-accent sm:text-[38px]">
                      {featured.title}
                    </h2>
                    <p className="mt-3 line-clamp-2 text-[15px] leading-7 text-ink-2">{featured.excerpt}</p>
                    <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm">
                      <span className="text-muted">
                        {featured.commentCount === 0
                          ? 'No comments yet'
                          : `${pluralize(featured.commentCount, 'comment')}`}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink transition-colors group-hover:text-accent">
                        Read the story
                        <ArrowUpRight className="size-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ) : loading ? (
                <div className="paper-card relative p-3" aria-hidden>
                  <div className="skeleton aspect-[16/10] rounded-[18px]" />
                  <div className="px-3 pb-4 pt-5 sm:px-4">
                    <div className="skeleton h-3 w-44 rounded-full" />
                    <div className="skeleton mt-4 h-9 w-11/12 rounded-lg" />
                    <div className="skeleton mt-2 h-9 w-2/3 rounded-lg" />
                    <div className="skeleton mt-4 h-3.5 w-full rounded-full" />
                    <div className="skeleton mt-2 h-3.5 w-4/5 rounded-full" />
                  </div>
                </div>
              ) : (
                <div className="paper-card relative p-8 sm:p-10">
                  <span className="font-serif text-6xl leading-none text-accent">“</span>
                  <p className="mt-2 font-serif text-[32px] leading-[1.1] text-ink">
                    The blank page is not empty. It is patient.
                  </p>
                  <p className="mt-5 text-sm leading-6 text-ink-2">
                    The latest story could not be loaded right now. The reading room is still open below.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section id="stories" className={`scroll-mt-24 ${showHero ? '' : 'pt-8 md:pt-12'}`}>
        <div className="wrap">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="eyebrow">{sectionEyebrow}</span>
              <h2 className="mt-4 max-w-2xl text-balance font-serif text-[42px] leading-[0.98] tracking-[-0.015em] text-ink sm:text-[52px]">
                {sectionTitle}
              </h2>
              <p className="mt-3 text-sm text-muted">{sectionCopy}</p>
            </div>
            {mine && user ? (
              <Link to="/write" className="btn btn-accent shrink-0 self-start sm:self-auto">
                <PenLine />
                New story
              </Link>
            ) : (
              !mine &&
              !isSearching && (
                <Link to={user ? '/write' : '/join'} className="btn btn-outline hidden shrink-0 sm:inline-flex">
                  <PenLine />
                  Add your voice
                </Link>
              )
            )}
          </div>

          <div className="mt-8 flex flex-col gap-4 border-y border-line py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div className="no-scrollbar -mx-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1 py-1">
              <button
                type="button"
                onClick={() => selectTag('')}
                className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors ${
                  tag === ''
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line text-ink-2 hover:border-line-strong hover:bg-paper-2 hover:text-ink'
                }`}
              >
                All stories
              </button>
              {pillTags.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => selectTag(isTagActive(item.tag) ? '' : item.tag)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors ${
                    isTagActive(item.tag)
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink-2 hover:border-line-strong hover:bg-paper-2 hover:text-ink'
                  }`}
                >
                  {item.tag}
                </button>
              ))}
            </div>

            <form onSubmit={submitSearch} className="relative w-full shrink-0 lg:w-[280px]" role="search">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
                strokeWidth={1.8}
              />
              <input
                type="search"
                value={queryInput}
                onChange={(event) => setQueryInput(event.target.value)}
                placeholder="Search titles, ideas, writers…"
                aria-label="Search stories"
                maxLength={80}
                className="field h-11 !rounded-full !pl-10 !pr-10 text-sm [&::-webkit-search-cancel-button]:hidden"
              />
              {queryInput && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-paper-2 hover:text-ink"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </form>
          </div>

          <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_276px]">
            <div className="min-w-0">
              {waitingForAuth ? (
                <div className="paper-card flex flex-col items-center px-6 py-16 text-center">
                  <span className="grid size-14 place-items-center rounded-full bg-paper-2 text-ink-2">
                    <PenLine className="size-6" />
                  </span>
                  <h3 className="mt-5 font-serif text-[32px] leading-none">Your stories are waiting</h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-ink-2">
                    Sign in to see your published stories, edit them, or start something new.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    <Link to="/signin?next=%2F%3Fmine%3D1" className="btn btn-dark">
                      Sign in
                    </Link>
                    <Link to="/join?next=%2F%3Fmine%3D1" className="btn btn-outline">
                      Create an account
                    </Link>
                  </div>
                </div>
              ) : loading ? (
                <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              ) : error ? (
                <div className="paper-card flex flex-col items-center px-6 py-14 text-center">
                  <span className="grid size-12 place-items-center rounded-full bg-[#f6dfd8] text-[#a53625]">
                    <RefreshCw className="size-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-[30px] leading-none">We lost the thread</h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-ink-2">{error}</p>
                  <button type="button" className="btn btn-dark mt-6" onClick={() => setReloadKey((key) => key + 1)}>
                    Try again
                  </button>
                </div>
              ) : feed.length === 0 ? (
                <div className="paper-card flex flex-col items-center px-6 py-16 text-center">
                  <span className="grid size-14 place-items-center rounded-full bg-paper-2 text-ink-2">
                    {isSearching ? <Search className="size-6" /> : <PenLine className="size-6" />}
                  </span>
                  <h3 className="mt-5 text-balance font-serif text-[32px] leading-none">
                    {isSearching
                      ? 'No stories match that yet'
                      : mine
                        ? 'Your first story starts here'
                        : 'The shelves are ready for a first story'}
                  </h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-ink-2">
                    {isSearching
                      ? 'Try a different phrase, or clear the filters to see everything in the reading room.'
                      : mine
                        ? 'Write about something you noticed, learned, or cannot stop thinking about.'
                        : 'There is nothing published yet. You could be the first person to leave something on the page.'}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    {isSearching ? (
                      <button type="button" className="btn btn-dark" onClick={() => navigate(buildUrl({ q: '', tag: '' }))}>
                        Clear filters
                      </button>
                    ) : (
                      <Link to={user ? '/write' : '/join'} className="btn btn-accent">
                        <PenLine />
                        Start writing
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid gap-x-6 gap-y-11 sm:grid-cols-2">
                  {feed.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              )}
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-5">
                <div className="paper-card p-5">
                  <h3 className="font-serif text-[25px] leading-none text-ink">Browse by topic</h3>
                  <div className="mt-4 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => selectTag('')}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                        tag === '' ? 'bg-paper-2 font-semibold text-ink' : 'text-ink-2 hover:bg-paper-2 hover:text-ink'
                      }`}
                    >
                      <span>All stories</span>
                      {!loading && posts && (
                        <span className="text-xs tabular-nums text-muted">{posts.length}</span>
                      )}
                    </button>
                    {sortedTags.map((item) => (
                      <button
                        key={item.tag}
                        type="button"
                        onClick={() => selectTag(isTagActive(item.tag) ? '' : item.tag)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                          isTagActive(item.tag)
                            ? 'bg-paper-2 font-semibold text-ink'
                            : 'text-ink-2 hover:bg-paper-2 hover:text-ink'
                        }`}
                      >
                        <span className="truncate">{item.tag}</span>
                        <span className="ml-2 text-xs tabular-nums text-muted">{item.count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-[24px] bg-night p-6 text-paper">
                  <span aria-hidden className="absolute -right-10 -top-12 size-36 rounded-full border border-white/10" />
                  <span aria-hidden className="absolute -right-4 -top-6 size-20 rounded-full bg-accent/80 blur-xl" />
                  <span className="relative font-serif text-5xl leading-none text-butter">“</span>
                  <p className="relative mt-1 font-serif text-[26px] italic leading-[1.12] text-paper">
                    The blank page is not empty. It is patient.
                  </p>
                  <p className="relative mt-4 text-xs leading-5 text-paper/50">A note on the editor’s desk</p>
                  <Link
                    to={user ? '/write' : '/signin?next=%2Fwrite'}
                    className="relative mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-butter no-underline transition-colors hover:text-white"
                  >
                    Write something
                    <ArrowUpRight className="size-4" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
