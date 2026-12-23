import { Link } from '../lib/router'

export function Logo({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    <Link
      to="/"
      aria-label="Margin home"
      className={`inline-flex shrink-0 items-center gap-2.5 no-underline ${className}`}
    >
      <span
        aria-hidden
        className={`relative grid size-9 place-items-center rounded-[12px] ${
          light ? 'bg-paper text-ink' : 'bg-ink text-paper'
        }`}
      >
        <span className="font-serif text-[22px] leading-none">M</span>
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-paper bg-accent" />
      </span>
      <span
        className={`font-serif text-[29px] leading-none tracking-[-0.01em] ${light ? 'text-paper' : 'text-ink'}`}
      >
        Margin<span className="text-accent">.</span>
      </span>
    </Link>
  )
}
