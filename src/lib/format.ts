const AVATAR_TONES = [
  { bg: '#f0d5c5', fg: '#944025' },
  { bg: '#d9e3d2', fg: '#3c5e43' },
  { bg: '#ead9ae', fg: '#71561c' },
  { bg: '#d5e0e8', fg: '#33556e' },
  { bg: '#ead3d9', fg: '#844156' },
  { bg: '#ddd7eb', fg: '#544984' },
]

const COVER_PALETTES = [
  { from: '#e5b07f', to: '#c65a32', ink: '#5a2618', shape: '#f6d9a8' },
  { from: '#b9cdbd', to: '#5e7d6c', ink: '#223e34', shape: '#eadcae' },
  { from: '#d7c6ac', to: '#96795c', ink: '#3f2e20', shape: '#f6e6ca' },
  { from: '#f0c98e', to: '#db7c4c', ink: '#60311e', shape: '#fbe6bd' },
  { from: '#a9c4cb', to: '#487083', ink: '#1d3642', shape: '#e9ddc4' },
  { from: '#d9b8bd', to: '#96586a', ink: '#472330', shape: '#f1d9c0' },
]

export function hashString(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function avatarTone(id: string) {
  return AVATAR_TONES[hashString(id) % AVATAR_TONES.length]
}

export function coverPalette(id: string) {
  return COVER_PALETTES[hashString(id) % COVER_PALETTES.length]
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(
    new Date(timestamp),
  )
}

export function formatMonthYear(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(timestamp))
}

export function relativeTime(timestamp: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000))
  if (seconds < 45) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.round(days / 7)}w ago`
  return formatDate(timestamp)
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

export function estimateReadingMinutes(text: string): number {
  return Math.max(1, Math.ceil(wordCount(text) / 220))
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}
