import { ArrowLeft, Eye, PenLine, RefreshCw, Send, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'

import { useAuth } from '../context/Auth'
import { ApiError, api } from '../lib/api'
import { estimateReadingMinutes, wordCount } from '../lib/format'
import { Markdown } from '../lib/markdown'
import { Link, useRouter } from '../lib/router'

const SUGGESTED_TAGS = [
  'Writing',
  'Engineering',
  'Design',
  'Culture',
  'Life',
  'Ideas',
  'Books',
  'Cities',
  'Food',
  'Slow Living',
  'Creative Life',
]

const MAX_TAGS = 4

type LoadState = 'loading' | 'ready' | 'notfound' | 'forbidden' | 'error'

function EditorSkeleton() {
  return (
    <div className="wrap max-w-6xl animate-fade pt-10" aria-hidden>
      <div className="skeleton h-4 w-28 rounded-full" />
      <div className="skeleton mt-4 h-10 w-64 rounded-xl" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_292px]">
        <div className="skeleton h-[620px] rounded-[24px]" />
        <div className="space-y-5">
          <div className="skeleton h-80 rounded-[24px]" />
          <div className="skeleton h-44 rounded-[24px]" />
        </div>
      </div>
    </div>
  )
}

function EditorMessage({
  title,
  message,
  retry,
}: {
  title: string
  message: string
  retry?: () => void
}) {
  return (
    <section className="wrap flex min-h-[58vh] flex-col items-center justify-center py-20 text-center">
      <span className="eyebrow">The writing desk</span>
      <h1 className="mt-5 max-w-xl text-balance font-serif text-[46px] leading-[1] tracking-[-0.015em] sm:text-[58px]">
        {title}
      </h1>
      <p className="mt-5 max-w-md text-[15px] leading-7 text-ink-2">{message}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {retry && (
          <button type="button" className="btn btn-dark" onClick={retry}>
            <RefreshCw />
            Try again
          </button>
        )}
        <Link to="/" className="btn btn-outline">
          <ArrowLeft />
          Back to stories
        </Link>
      </div>
    </section>
  )
}

export function EditorPage({ mode, id }: { mode: 'create' | 'edit'; id?: string }) {
  const { user, loading: authLoading } = useAuth()
  const { navigate } = useRouter()
  const formRef = useRef<HTMLFormElement>(null)

  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [tab, setTab] = useState<'write' | 'preview'>('write')

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [loadState, setLoadState] = useState<LoadState>(mode === 'edit' ? 'loading' : 'ready')
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const isEdit = mode === 'edit'
  const cancelHref = isEdit && id ? `/posts/${id}` : user ? '/?mine=1' : '/'

  useEffect(() => {
    document.title =
      mode === 'edit' ? 'Edit story — Margin' : 'New story — Margin'
  }, [mode])

  // Send signed-out writers to sign in, then bring them back to the editor.
  useEffect(() => {
    if (authLoading || user) return
    const next = encodeURIComponent(isEdit && id ? `/edit/${id}` : '/write')
    navigate(`/signin?next=${next}`)
  }, [authLoading, user, isEdit, id, navigate])

  useEffect(() => {
    if (!isEdit) return
    if (!user) return
    if (!id) {
      setLoadState('notfound')
      return
    }

    let active = true
    setLoadState('loading')
    setLoadError('')
    api
      .getPost(id)
      .then((result) => {
        if (!active) return
        if (result.post.author.id !== user.id) {
          setLoadState('forbidden')
          return
        }
        setTitle(result.post.title)
        setExcerpt(result.post.excerpt)
        setContent(result.post.content)
        setTags(result.post.tags)
        setLoadState('ready')
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 404) {
          setLoadState('notfound')
        } else {
          setLoadError(error instanceof Error ? error.message : 'Could not load this story.')
          setLoadState('error')
        }
      })

    return () => {
      active = false
    }
  }, [isEdit, id, user, reloadKey])

  const clearError = (field: string) => {
    if (!fieldErrors[field]) return
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const addTag = (raw: string) => {
    const value = raw.trim().replace(/^#+/, '').replace(/\s+/g, ' ')
    if (!value) return
    if (value.length > 24) {
      setFieldErrors((current) => ({ ...current, tags: 'Each tag must be 24 characters or fewer.' }))
      return
    }
    if (tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) {
      setTagInput('')
      return
    }
    if (tags.length >= MAX_TAGS) {
      setFieldErrors((current) => ({ ...current, tags: `You can add up to ${MAX_TAGS} tags.` }))
      return
    }
    setTags((current) => [...current, value])
    setTagInput('')
    clearError('tags')
  }

  const removeTag = (value: string) => {
    setTags((current) => current.filter((tag) => tag !== value))
    clearError('tags')
  }

  const toggleSuggestedTag = (value: string) => {
    if (tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) {
      removeTag(tags.find((tag) => tag.toLowerCase() === value.toLowerCase()) ?? value)
      return
    }
    if (tags.length >= MAX_TAGS) {
      setFieldErrors((current) => ({ ...current, tags: `You can add up to ${MAX_TAGS} tags.` }))
      return
    }
    addTag(value)
  }

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag(tagInput)
    } else if (event.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((current) => current.slice(0, -1))
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return

    const pendingTag = tagInput.trim()
    let nextTags = tags
    if (pendingTag) {
      const value = pendingTag.replace(/^#+/, '').replace(/\s+/g, ' ')
      if (value.length > 24) {
        setFieldErrors((current) => ({ ...current, tags: 'Each tag must be 24 characters or fewer.' }))
        return
      }
      if (!nextTags.some((tag) => tag.toLowerCase() === value.toLowerCase())) {
        if (nextTags.length >= MAX_TAGS) {
          setFieldErrors((current) => ({ ...current, tags: `You can add up to ${MAX_TAGS} tags.` }))
          return
        }
        nextTags = [...nextTags, value]
        setTags(nextTags)
        setTagInput('')
      }
    }

    const errors: Record<string, string> = {}
    if (title.trim().length < 3) errors.title = 'Give your story a title of at least 3 characters.'
    if (excerpt.trim() && excerpt.trim().length < 10) {
      errors.excerpt = 'Make the short description a little longer, or leave it empty.'
    }
    if (content.trim().length < 20) errors.content = 'Write at least 20 characters before you publish.'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setFormError('A couple of fields still need your attention.')
      setTab('write')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSaving(true)
    setFormError('')
    setFieldErrors({})
    try {
      const input = {
        title: title.trim(),
        excerpt: excerpt.trim(),
        content: content.trim(),
        tags: nextTags,
      }
      const result = isEdit && id ? await api.updatePost(id, input) : await api.createPost(input)
      navigate(`/posts/${result.post.id}`)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.field) setFieldErrors({ [error.field]: error.message })
        setFormError(error.message)
        if (error.field === 'title' || error.field === 'excerpt' || error.field === 'content') {
          setTab('write')
        }
      } else {
        setFormError('Could not save your story. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || !user) {
    return (
      <section className="wrap flex min-h-[58vh] flex-col items-center justify-center py-20 text-center">
        <p className="eyebrow">The writing desk</p>
        <h1 className="mt-5 font-serif text-[42px] leading-none">Taking you to sign in…</h1>
        <p className="mt-4 text-sm text-muted">Your ideas will be waiting when you get back.</p>
      </section>
    )
  }

  if (isEdit && loadState === 'loading') return <EditorSkeleton />

  if (isEdit && loadState === 'notfound') {
    return (
      <EditorMessage
        title="This story can’t be found."
        message="It may have been deleted while you were away. Head back to the reading room to find something else."
      />
    )
  }

  if (isEdit && loadState === 'forbidden') {
    return (
      <EditorMessage
        title="This story belongs to someone else."
        message="You can only edit stories that you wrote. Your own stories are waiting on your desk."
      />
    )
  }

  if (isEdit && loadState === 'error') {
    return (
      <EditorMessage
        title="We couldn’t open the editor."
        message={loadError || 'Something interrupted the request. Please try again.'}
        retry={() => setReloadKey((key) => key + 1)}
      />
    )
  }

  const words = wordCount(content)
  const minutes = estimateReadingMinutes(content)
  const tagsFull = tags.length >= MAX_TAGS

  return (
    <section className="wrap max-w-6xl pb-6 pt-8 md:pt-10">
      <div className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to={cancelHref}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted no-underline transition-colors hover:text-ink"
          >
            <ArrowLeft className="size-4" />
            {isEdit ? 'Back to story' : 'Back to stories'}
          </Link>
          <h1 className="mt-4 font-serif text-[38px] leading-none tracking-[-0.015em] text-ink sm:text-[46px]">
            {isEdit ? 'Shape your story' : 'A new story'}
          </h1>
          <p className="mt-3 text-sm text-muted">
            {isEdit
              ? 'Make the changes you want, then save them for your readers.'
              : 'Start anywhere. You can edit everything before you publish.'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <Link to={cancelHref} className="btn btn-soft">
            Cancel
          </Link>
          <button
            type="button"
            className="btn btn-accent"
            disabled={saving}
            onClick={() => formRef.current?.requestSubmit()}
          >
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Publish story'}
            {!saving && <Send />}
          </button>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#e3b8ad] bg-[#f9e8e3] px-4 py-3 text-sm text-[#8e2f20]"
        >
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-current" />
          <span>{formError}</span>
        </div>
      )}

      <form ref={formRef} onSubmit={submit} noValidate className="mt-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_292px]">
          <div className="paper-card min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
              <div role="tablist" aria-label="Editor view" className="inline-flex rounded-full bg-paper-2 p-1">
                <button
                  type="button"
                  role="tab"
                  id="tab-write"
                  aria-selected={tab === 'write'}
                  aria-controls="editor-panel"
                  onClick={() => setTab('write')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                    tab === 'write' ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  <PenLine className="size-3.5" />
                  Write
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-preview"
                  aria-selected={tab === 'preview'}
                  aria-controls="editor-panel"
                  onClick={() => setTab('preview')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                    tab === 'preview' ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  <Eye className="size-3.5" />
                  Preview
                </button>
              </div>
              <span className="text-xs tabular-nums text-muted">
                {words} {words === 1 ? 'word' : 'words'} · {minutes} min read
              </span>
            </div>

            <div id="editor-panel" role="tabpanel" aria-labelledby={tab === 'write' ? 'tab-write' : 'tab-preview'}>
              {tab === 'write' ? (
                <div className="p-5 sm:p-8 md:p-10">
                  <label htmlFor="story-title" className="field-label">
                    Title
                  </label>
                  <textarea
                    id="story-title"
                    rows={2}
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value)
                      clearError('title')
                    }}
                    maxLength={120}
                    placeholder="Give your story a title…"
                    autoFocus={!isEdit}
                    aria-invalid={Boolean(fieldErrors.title)}
                    className="w-full resize-none border-0 bg-transparent p-0 font-serif text-[36px] leading-[1.04] tracking-[-0.015em] text-ink placeholder:text-[#b3a696] focus:outline-none sm:text-[44px]"
                  />
                  {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}

                  <div className="mt-6">
                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor="story-excerpt" className="field-label !mb-0">
                        Short description <span className="font-normal text-muted">· optional</span>
                      </label>
                      <span className="text-[11px] tabular-nums text-muted">{excerpt.length}/240</span>
                    </div>
                    <textarea
                      id="story-excerpt"
                      rows={2}
                      value={excerpt}
                      onChange={(event) => {
                        setExcerpt(event.target.value)
                        clearError('excerpt')
                      }}
                      maxLength={240}
                      placeholder="One or two lines that make a reader curious. Leave it empty and we’ll use your opening."
                      aria-invalid={Boolean(fieldErrors.excerpt)}
                      className="field mt-2 resize-none !bg-transparent"
                    />
                    {fieldErrors.excerpt ? (
                      <p className="field-error">{fieldErrors.excerpt}</p>
                    ) : (
                      <p className="mt-2 text-xs leading-5 text-muted">
                        This appears on story cards and at the top of your story.
                      </p>
                    )}
                  </div>

                  <div className="my-7 h-px bg-line" />

                  <label htmlFor="story-content" className="field-label">
                    Story
                  </label>
                  <textarea
                    id="story-content"
                    value={content}
                    onChange={(event) => {
                      setContent(event.target.value)
                      clearError('content')
                    }}
                    maxLength={30_000}
                    placeholder={'Tell it plainly. Start anywhere…\n\nMarkdown works here: **bold**, *italic*, ## headings, > quotes, and - lists.'}
                    aria-invalid={Boolean(fieldErrors.content)}
                    className="mt-2 min-h-[440px] w-full resize-y border-0 bg-transparent p-0 text-[16.5px] leading-[1.8] text-ink-2 placeholder:text-[#aa9e90] focus:outline-none"
                  />
                  {fieldErrors.content && <p className="field-error">{fieldErrors.content}</p>}
                </div>
              ) : (
                <div className="p-5 sm:p-8 md:p-10">
                  {title.trim() ? (
                    <h2 className="text-balance font-serif text-[38px] leading-[1] tracking-[-0.015em] text-ink sm:text-[46px]">
                      {title}
                    </h2>
                  ) : (
                    <p className="font-serif text-[38px] leading-none text-[#b3a696]">Your title will appear here</p>
                  )}
                  {excerpt.trim() && (
                    <p className="mt-5 text-pretty text-[17px] leading-[1.7] text-ink-2">{excerpt}</p>
                  )}
                  {tags.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span key={tag} className="chip border border-line bg-paper/70 text-ink-2">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="my-7 h-px bg-line" />
                  {content.trim().length >= 20 ? (
                    <Markdown content={content} className="prose-margin" />
                  ) : (
                    <div className="rounded-[20px] border border-dashed border-line-strong px-6 py-10 text-center">
                      <p className="font-serif text-[26px] leading-none text-ink">Nothing to preview yet</p>
                      <p className="mt-2.5 text-sm text-muted">Switch back to Write and add a few lines.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-5">
            <div className="paper-card p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-[26px] leading-none text-ink">Tags</h2>
                <span className="text-xs tabular-nums text-muted">
                  {tags.length}/{MAX_TAGS}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-muted">Pick up to four. Tags help readers find your story.</p>

              <div className="mt-4 flex min-h-8 flex-wrap gap-1.5">
                {tags.length === 0 ? (
                  <span className="text-xs leading-6 text-muted">No tags yet.</span>
                ) : (
                  tags.map((tag) => (
                    <span key={tag} className="chip bg-ink pl-3 pr-1.5 text-paper">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="grid size-5 place-items-center rounded-full text-paper/65 transition-colors hover:bg-white/15 hover:text-white"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>

              <label htmlFor="custom-tag" className="sr-only">
                Add a custom tag
              </label>
              <input
                id="custom-tag"
                value={tagInput}
                onChange={(event) => {
                  setTagInput(event.target.value)
                  clearError('tags')
                }}
                onKeyDown={handleTagKeyDown}
                onBlur={() => addTag(tagInput)}
                placeholder="Add your own, press Enter"
                maxLength={40}
                className="field mt-3 !h-10 !text-[13px]"
              />
              {fieldErrors.tags && <p className="field-error">{fieldErrors.tags}</p>}

              <div className="mt-5 border-t border-line pt-4">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Suggested</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SUGGESTED_TAGS.map((suggestion) => {
                    const active = tags.some((tag) => tag.toLowerCase() === suggestion.toLowerCase())
                    return (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => toggleSuggestedTag(suggestion)}
                        disabled={!active && tagsFull}
                        aria-pressed={active}
                        className={`rounded-full border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          active
                            ? 'border-accent bg-accent-soft text-accent-2'
                            : 'border-line text-ink-2 hover:border-line-strong hover:bg-paper-2 hover:text-ink'
                        }`}
                      >
                        {suggestion}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-line bg-paper-2/70 p-5">
              <h3 className="font-serif text-[24px] leading-none text-ink">A little formatting</h3>
              <ul className="mt-4 space-y-2.5 text-[12.5px] leading-5 text-ink-2">
                <li>
                  <code className="rounded bg-white/70 px-1.5 py-0.5 text-[11.5px]">## Heading</code> for a section
                  title
                </li>
                <li>
                  <code className="rounded bg-white/70 px-1.5 py-0.5 text-[11.5px]">**bold**</code> and{' '}
                  <code className="rounded bg-white/70 px-1.5 py-0.5 text-[11.5px]">*italic*</code> for emphasis
                </li>
                <li>
                  <code className="rounded bg-white/70 px-1.5 py-0.5 text-[11.5px]">&gt; Quote</code> for a line
                  worth pausing on
                </li>
                <li>
                  <code className="rounded bg-white/70 px-1.5 py-0.5 text-[11.5px]">- Item</code> for a list
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </form>
    </section>
  )
}
