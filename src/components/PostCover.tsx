import { coverPalette } from '../lib/format'
import type { Post } from '../lib/types'

export function PostCover({
  post,
  className = '',
  eager = false,
}: {
  post: Pick<Post, 'id' | 'title' | 'coverImage'>
  className?: string
  eager?: boolean
}) {
  if (post.coverImage) {
    return (
      <img
        src={post.coverImage}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        className={`h-full w-full object-cover ${className}`}
      />
    )
  }

  const palette = coverPalette(post.id)
  const letter = post.title.trim().charAt(0).toUpperCase() || 'M'

  return (
    <div
      aria-hidden
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${palette.from} 0%, ${palette.to} 100%)` }}
    >
      <svg viewBox="0 0 400 250" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        <circle cx="325" cy="40" r="92" fill={palette.shape} opacity=".55" />
        <circle cx="325" cy="40" r="62" fill="none" stroke={palette.ink} strokeOpacity=".25" strokeWidth="1.5" />
        <path d="M-20 205C60 150 140 178 210 210S350 244 430 190V280H-20Z" fill={palette.ink} opacity=".2" />
        <path d="M-20 228C70 184 150 204 230 232S356 252 430 214" fill="none" stroke={palette.shape} strokeWidth="2.5" opacity=".55" />
        <g stroke={palette.ink} strokeOpacity=".28" strokeWidth="1.5">
          <path d="M32 36h56M32 48h34" />
        </g>
      </svg>
      <span
        className="relative font-serif text-[7.5rem] leading-none drop-shadow-sm"
        style={{ color: palette.ink }}
      >
        {letter}
      </span>
      <span
        className="absolute bottom-5 right-5 font-serif text-xl italic"
        style={{ color: palette.ink, opacity: 0.65 }}
      >
        Margin
      </span>
    </div>
  )
}
