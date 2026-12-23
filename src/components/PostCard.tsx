import { ArrowUpRight, MessageCircle } from 'lucide-react'

import { Avatar } from './Avatar'
import { PostCover } from './PostCover'
import { formatDate } from '../lib/format'
import { Link } from '../lib/router'
import type { Post } from '../lib/types'

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="group flex h-full flex-col">
      <Link to={`/posts/${post.id}`} className="flex h-full flex-col no-underline">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[22px] bg-paper-2">
          <PostCover
            post={post}
            eager
            className="transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
          {post.tags[0] && (
            <span className="chip absolute left-4 top-4 bg-paper/95 text-ink shadow-sm backdrop-blur-sm">
              {post.tags[0]}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col pt-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
            <Avatar name={post.author.name} id={post.author.id} size="xs" />
            <span className="font-medium text-ink-2">{post.author.name}</span>
            <span aria-hidden>·</span>
            <span>{formatDate(post.createdAt)}</span>
            <span aria-hidden>·</span>
            <span>{post.readingMinutes} min read</span>
          </div>

          <h3 className="mt-3 text-balance font-serif text-[27px] leading-[1.08] tracking-[-0.01em] text-ink transition-colors duration-200 group-hover:text-accent sm:text-[29px]">
            {post.title}
          </h3>

          <p className="mt-2.5 line-clamp-2 text-[14.5px] leading-[1.65] text-ink-2">{post.excerpt}</p>

          <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-[13px]">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <MessageCircle className="size-3.5" strokeWidth={1.8} />
              {post.commentCount === 0
                ? 'Start the conversation'
                : `${post.commentCount} ${post.commentCount === 1 ? 'comment' : 'comments'}`}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-ink transition-colors group-hover:text-accent">
              Read story
              <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  )
}
