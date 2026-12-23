import { avatarTone, initials } from '../lib/format'

const SIZES = {
  xs: 'size-6 text-[9px]',
  sm: 'size-8 text-[10px]',
  md: 'size-10 text-xs',
  lg: 'size-12 text-sm',
  xl: 'size-16 text-lg',
} as const

export function Avatar({
  name,
  id,
  size = 'md',
  className = '',
}: {
  name: string
  id: string
  size?: keyof typeof SIZES
  className?: string
}) {
  const tone = avatarTone(id)
  return (
    <span
      aria-hidden
      className={`inline-grid shrink-0 place-items-center rounded-full font-bold tracking-wide ring-1 ring-black/5 ${SIZES[size]} ${className}`}
      style={{ backgroundColor: tone.bg, color: tone.fg }}
    >
      {initials(name)}
    </span>
  )
}
