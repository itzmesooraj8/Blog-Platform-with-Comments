import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MessageCircle,
  Pencil,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Avatar } from '../components/Avatar'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PostCover } from '../components/PostCover'
import { useAuth } from '../context/Auth'
import { ApiError, api } from '../lib/api'
import { formatDate, relativeTime } from '../lib/format'
import { Markdown } from '../lib/markdown'
import { Link, useRouter } from '../lib/router'
import type { Comment, Post } from '../lib/types'

type Status = 'loading' | 'ready' | 'notfound' | 'error'

function ArticleSkeleton() {
  return (
    <div className="wrap max-w-4xl animate-fade pt-12 md:pt-16" aria-hidden>
      <div className="skeleton mx-auto h-4 w-24 rounded-full" />
      <div className="skeleton mx-auto mt-8 h-5 w-40 rounded-full" />
      <div className="skeleton mx-auto mt-6 h-12 w-full rounded-xl" />
      <div className="skeleton mx-auto mt-3 h-12 w-4/5 rounded-xl" />
      <div className="skeleton mx-auto mt-6 h-4 w-2/3 rounded-full" />
      <div className="skeleton mx-auto mt-8 h-10 w-64 rounded-full" />
      <div className="skeleton mt-12 aspect-[16/9] w-full rounded-[28px]" />
      <div className="mx-auto mt-12 max-w-[700px] space-y-4">
        <div className="skeleton h-4 w-full rounded-full" />
        <div className="skeleton h-4 w-11/12 rounded-full" />
        <div className="skeleton h-4 w-full rounded-full" />
        <div className="skeleton h-4 w-3/4 rounded-full" />
        <div className="skeleton mt-8 h-8 w-1/2 rounded-lg" />
        <div className="skeleton h-4 w-full rounded-full" />
        <div className="skeleton h-4 w-5/6 rounded-full" />
      </div>
    </div>
  )
}

function MessagePage({
  code,
  title,
  message,
  onRetry,
  actionTo,
  actionLabel,
}: {
  code: string
  title: string
  message: string
  onRetry?: () => void
  actionTo?: string
  actionLabel?: string
}) {
  return (
    <section className="wrap flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
      <span className="eyebrow">{code}</span>
      <h1 className="mt-5 max-w-xl text-balance font-serif text-[48px] leading-[0.98] tracking-[-0.015em] sm:text-[64px]">
        {title}
      </h1>
      <p className="mt-5 max-w-md text-[15px] leading-7 text-ink-2">{message}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button type="button" className="btn btn-dark" onClick={onRetry}>
            <RefreshCw />
            Try again
          </button>
        )}
        {actionTo && actionLabel && (
          <Link to={actionTo} className="btn btn-dark">
            <ArrowLeft />
            {actionLabel}
          </Link>
        )}
        {!actionTo && (
          <Link to="/" className="btn btn-dark">
            <ArrowLeft />
            Back to all stories
          </Link>
        )}
      </div>
    </section>
  )
}

export function PostPage({ id }: { id: string }) {
  const { user, refresh } = useAuth()
  const { navigate } = useRouter()

  const [post, setPost] = useState<Post | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [commentText, setCommentText] = useState('')
  const [commentError, setCommentError] = useState('')
  const [commenting, setCommenting] = useState(false)

  const [postDialogOpen, setPostDialogOpen] = useState(false)
  const [postDeleting, setPostDeleting] = useState(false)
  const [actionError, setActionError] = useState('')

  const [commentToDelete, setCommentToDelete] = useState<Comment | null>(null)
  const [commentDeleting, setCommentDeleting] = useState(false)

  useEffect(() => {
    let active = true
    setStatus('loading')
    setPost(null)
    setComments([])
    setCommentText('')
    setCommentError('')
    setActionError('')

    Promise.all([api.getPost(id), api.getComments(id)])
      .then(([postResult, commentResult]) => {
        if (!active) return
        setPost(postResult.post)
        setComments(commentResult.comments)
        setStatus('ready')
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 404) {
          setStatus('notfound')
        } else {
          setLoadError(error instanceof Error ? error.message : 'Could not load this story.')
          setStatus('error')
        }
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  useEffect(() => {
    if (post) document.title = `${post.title} — Margin`
    else if (status === 'notfound') document.title = 'Story not found — Margin'
  }, [post, status])

  const isOwner = Boolean(user && post && user.id === post.author.id)
  const nextPath = encodeURIComponent(`/posts/${id}`)

  const submitComment = async (event: FormEvent) => {
    event.preventDefault()
    const value = commentText.trim()
    if (!value) {
      setCommentError('Write a comment first.')
      return
    }
    if (value.length > 1000) {
      setCommentError('Keep comments to 1,000 characters or fewer.')
      return
    }
    if (commenting) return

    setCommenting(true)
    setCommentError('')
    try {
      const result = await api.addComment(id, value)
      setComments((current) => [...current, result.comment])
      setPost((current) => (current ? { ...current, commentCount: current.commentCount + 1 } : current))
      setCommentText('')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await refresh()
        setCommentError('Your session ended. Sign in again to post your comment.')
      } else {
        setCommentError(error instanceof Error ? error.message : 'Could not post your comment.')
      }
    } finally {
      setCommenting(false)
    }
  }

  const deletePost = async () => {
    if (!post) return
    setPostDeleting(true)
    setActionError('')
    try {
      await api.deletePost(post.id)
      navigate(isOwner ? '/?mine=1' : '/')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not delete this story.')
      setPostDialogOpen(false)
    } finally {
      setPostDeleting(false)
    }
  }

  const deleteComment = async () => {
    if (!commentToDelete) return
    setCommentDeleting(true)
    setCommentError('')
    try {
      await api.deleteComment(commentToDelete.id)
      setComments((current) => current.filter((comment) => comment.id !== commentToDelete.id))
      setPost((current) =>
        current ? { ...current, commentCount: Math.max(0, current.commentCount - 1) } : current,
      )
      setCommentToDelete(null)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await refresh()
        setCommentError('Your session ended. Sign in again to manage comments.')
      } else {
        setCommentError(error instanceof Error ? error.message : 'Could not delete this comment.')
      }
      setCommentToDelete(null)
    } finally {
      setCommentDeleting(false)
    }
  }

  if (status === 'loading') return <ArticleSkeleton />

  if (status === 'notfound') {
    return (
      <MessagePage
        code="404 · Missing page"
        title="This story has left the room."
        message="It may have been deleted, or the link may be wrong. The rest of the reading room is still open."
      />
    )
  }

  if (status === 'error' || !post) {
    return (
      <MessagePage
        code="Connection lost"
        title="We couldn’t open this story."
        message={loadError || 'Something interrupted the request. Please try again in a moment.'}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    )
  }

  const wasEdited = post.updatedAt - post.createdAt > 60_000

  return (
    <>
      <article>
        <header className="wrap pt-8 md:pt-12">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <Link
              to={isOwner ? '/?mine=1' : '/'}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted no-underline transition-colors hover:text-ink"
            >
              <ArrowLeft className="size-4" />
              {isOwner ? 'My stories' : 'All stories'}
            </Link>

            {isOwner && (
              <div className="flex items-center gap-2">
                <Link to={`/edit/${post.id}`} className="btn btn-soft btn-sm">
                  <Pencil />
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-soft btn-sm text-[#a53625] hover:bg-[#f6dfd8]"
                  onClick={() => setPostDialogOpen(true)}
                >
                  <Trash2 />
                  Delete
                </button>
              </div>
            )}
          </div>

          {actionError && (
            <div
              role="alert"
              className="mx-auto mt-6 max-w-3xl rounded-2xl border border-[#e3b8ad] bg-[#f9e8e3] px-4 py-3 text-center text-sm text-[#8e2f20]"
            >
              {actionError}
            </div>
          )}

          <div className="mx-auto mt-10 max-w-3xl text-center md:mt-14">
            {post.tags.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/?tag=${encodeURIComponent(tag)}`}
                    className="chip border border-line bg-paper/70 text-ink-2 no-underline transition-colors hover:border-line-strong hover:bg-paper-2 hover:text-ink"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            )}

            <h1 className="mt-6 text-balance font-serif text-[44px] leading-[0.96] tracking-[-0.02em] text-ink sm:text-[60px] md:text-[70px]">
              {post.title}
            </h1>

            {post.excerpt && (
              <p className="mx-auto mt-6 max-w-2xl text-pretty text-[17px] leading-[1.7] text-ink-2 sm:text-[19px]">
                {post.excerpt}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-3 text-[13px] text-muted">
              <div className="flex items-center gap-2.5">
                <Avatar name={post.author.name} id={post.author.id} size="sm" />
                <span className="text-sm font-semibold text-ink">{post.author.name}</span>
              </div>
              <span aria-hidden className="hidden h-4 w-px bg-line-strong sm:block" />
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" strokeWidth={1.8} />
                {formatDate(post.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" strokeWidth={1.8} />
                {post.readingMinutes} min read
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="size-3.5" strokeWidth={1.8} />
                {post.commentCount === 0
                  ? 'No comments'
                  : `${post.commentCount} ${post.commentCount === 1 ? 'comment' : 'comments'}`}
              </span>
            </div>
          </div>
        </header>

        <div className="wrap mt-10 max-w-5xl md:mt-14">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[24px] bg-paper-2 shadow-[0_36px_70px_-46px_rgb(60_42_24/0.55)] sm:rounded-[30px]">
            <PostCover post={post} eager />
          </div>
        </div>

        <div className="wrap mt-10 max-w-[740px] md:mt-14">
          <Markdown content={post.content} className="prose-margin" />

          <div className="mt-12 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                to={`/?tag=${encodeURIComponent(tag)}`}
                className="chip border border-line bg-paper/70 text-ink-2 no-underline transition-colors hover:border-line-strong hover:bg-paper-2 hover:text-ink"
              >
                {tag}
              </Link>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-5 rounded-[24px] border border-line bg-white/40 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={post.author.name} id={post.author.id} size="xl" />
              <div>
                <p className="eyebrow !text-[10px]">Written by</p>
                <p className="mt-2 font-serif text-[28px] leading-none text-ink">{post.author.name}</p>
                <p className="mt-2 text-xs text-muted">
                  {formatDate(post.createdAt)}
                  {wasEdited ? ` · Updated ${formatDate(post.updatedAt)}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="text-link self-start text-sm sm:self-auto"
              onClick={() => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              Leave a comment
              <MessageCircle className="size-4" />
            </button>
          </div>
        </div>
      </article>

      <section id="comments" aria-labelledby="comments-title" className="wrap mt-16 max-w-[800px] scroll-mt-24 md:mt-20">
        <div className="border-t border-line-strong pt-10">
          <span className="eyebrow">Join in</span>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <h2 id="comments-title" className="font-serif text-[40px] leading-none tracking-[-0.01em] text-ink sm:text-[46px]">
              Conversation
              <span className="ml-2 align-middle font-sans text-base font-medium tabular-nums text-muted">
                {post.commentCount}
              </span>
            </h2>
            <p className="text-sm text-muted">Thoughtful replies are welcome.</p>
          </div>

          <div className="mt-7">
            {user ? (
              <form onSubmit={submitComment} className="flex gap-3.5">
                <Avatar name={user.name} id={user.id} size="md" className="mt-1 hidden sm:inline-grid" />
                <div className="min-w-0 flex-1">
                  <label htmlFor="comment" className="sr-only">
                    Add a comment
                  </label>
                  <textarea
                    id="comment"
                    className="field min-h-[112px] resize-y"
                    placeholder="Add to the conversation…"
                    value={commentText}
                    onChange={(event) => {
                      setCommentText(event.target.value)
                      if (commentError) setCommentError('')
                    }}
                    maxLength={1000}
                    aria-invalid={Boolean(commentError)}
                    aria-describedby="comment-help"
                  />
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                    <p
                      id="comment-help"
                      className={`text-xs leading-5 ${commentError ? 'text-[#a23324]' : 'text-muted'}`}
                      role={commentError ? 'alert' : undefined}
                    >
                      {commentError || 'Be kind. Add something to the story.'}
                    </p>
                    <div className="flex items-center gap-3">
                      {commentText.length > 800 && (
                        <span className="text-xs tabular-nums text-muted">{commentText.length}/1000</span>
                      )}
                      <button
                        type="submit"
                        className="btn btn-dark btn-sm"
                        disabled={commenting || !commentText.trim()}
                      >
                        {commenting ? 'Posting…' : 'Post comment'}
                        <Send />
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <div className="paper-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <p className="font-semibold text-ink">Have a thought to add?</p>
                  <p className="mt-1.5 text-sm leading-6 text-ink-2">
                    Sign in or create an account to join the conversation.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2.5">
                  <Link to={`/signin?next=${nextPath}`} className="btn btn-dark btn-sm">
                    Sign in
                  </Link>
                  <Link to={`/join?next=${nextPath}`} className="btn btn-outline btn-sm">
                    Join Margin
                  </Link>
                </div>
              </div>
            )}

            {!user && commentError && (
              <p role="alert" className="mt-3 text-sm text-[#a23324]">
                {commentError}
              </p>
            )}
          </div>

          {comments.length === 0 ? (
            <div className="mt-8 rounded-[22px] border border-dashed border-line-strong px-6 py-10 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-paper-2 text-ink-2">
                <MessageCircle className="size-5" />
              </span>
              <p className="mt-4 font-serif text-[28px] leading-none text-ink">No comments yet</p>
              <p className="mt-2.5 text-sm text-muted">Be the first to leave a thoughtful note.</p>
            </div>
          ) : (
            <ol className="mt-8 divide-y divide-line">
              {comments.map((comment) => {
                const canDelete = Boolean(user && (user.id === comment.author.id || isOwner))
                const isPostAuthor = comment.author.id === post.author.id
                const isMe = user?.id === comment.author.id
                return (
                  <li key={comment.id} className="flex gap-3.5 py-6 first:pt-0 last:pb-0">
                    <Avatar name={comment.author.name} id={comment.author.id} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-semibold text-ink">{comment.author.name}</span>
                        {isPostAuthor && (
                          <span className="chip bg-accent-soft text-accent-2">Author</span>
                        )}
                        {isMe && !isPostAuthor && (
                          <span className="chip bg-paper-2 text-muted">You</span>
                        )}
                        <time className="text-xs text-muted" dateTime={new Date(comment.createdAt).toISOString()}>
                          {relativeTime(comment.createdAt)}
                        </time>
                        {canDelete && (
                          <button
                            type="button"
                            className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted transition-colors hover:bg-[#f6dfd8] hover:text-[#a53625]"
                            onClick={() => setCommentToDelete(comment)}
                            aria-label={`Delete comment by ${comment.author.name}`}
                          >
                            <Trash2 className="size-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-7 text-ink-2">
                        {comment.content}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={postDialogOpen}
        title="Delete this story?"
        message={`“${post.title}” and its ${post.commentCount === 1 ? '1 comment' : `${post.commentCount} comments`} will be removed for good. This cannot be undone.`}
        confirmLabel="Delete story"
        busy={postDeleting}
        onConfirm={() => void deletePost()}
        onCancel={() => setPostDialogOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(commentToDelete)}
        title="Delete this comment?"
        message="The comment will disappear for everyone. This cannot be undone."
        confirmLabel="Delete comment"
        busy={commentDeleting}
        onConfirm={() => void deleteComment()}
        onCancel={() => setCommentToDelete(null)}
      />
    </>
  )
}
