import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'

/**
 * Margin API. Hono runs on the Cloudflare Worker in front of the SPA and talks
 * to D1. Every handler returns JSON; the asset fallback handles page routes.
 */

export type Env = {
  ASSETS: Fetcher
  DB: D1Database
}

type PublicUser = {
  id: string
  name: string
  email: string
}

type SessionUser = PublicUser

type AppEnv = {
  Bindings: Env
  Variables: { user: SessionUser | null }
}

type UserRow = PublicUser & { password_hash: string }
type PostRow = {
  id: string
  title: string
  excerpt: string
  content: string
  tags: string
  coverImage: string | null
  readingMinutes: number
  createdAt: number
  updatedAt: number
  authorId: string
  authorName: string
  commentCount: number
}
type CommentRow = {
  id: string
  content: string
  createdAt: number
  authorId: string
  authorName: string
  postId?: string
}

const COOKIE_NAME = 'margin_session'
const SESSION_DAYS = 30
const PBKDF2_ITERATIONS = 100_000
const encoder = new TextEncoder()

const POST_SELECT = `
  SELECT
    p.id,
    p.title,
    p.excerpt,
    p.content,
    p.tags,
    p.cover_image AS "coverImage",
    p.reading_minutes AS "readingMinutes",
    p.created_at AS "createdAt",
    p.updated_at AS "updatedAt",
    p.author_id AS "authorId",
    u.name AS "authorName",
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS "commentCount"
  FROM posts p
  JOIN users u ON u.id = p.author_id
`

const app = new Hono<AppEnv>()

app.use('/api/*', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
})

// Reject state-changing requests that come from another site. Browsers send
// both Origin and Sec-Fetch-Site. A proxy can rewrite Host, so a fetch the
// browser marks as same-origin is trusted; for older clients we compare the
// Origin host with the request host. Requests without either header (curl,
// server-to-server) are allowed. SameSite=Lax on the session cookie is the
// second layer of protection.
app.use('/api/*', async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = c.req.header('origin')
    const fetchSite = c.req.header('sec-fetch-site')?.toLowerCase()

    if (origin) {
      const forwardedHost = c.req.header('x-forwarded-host')?.split(',')[0]?.trim()
      const allowedHosts = new Set(
        [forwardedHost, c.req.header('host'), new URL(c.req.url).host].filter((host): host is string => Boolean(host)),
      )
      let originHost = ''
      try {
        originHost = new URL(origin).host
      } catch {
        originHost = ''
      }
      const sameOrigin = Boolean(originHost) && allowedHosts.has(originHost)
      if (!sameOrigin && fetchSite !== 'same-origin') {
        return c.json({ error: 'This request came from an untrusted origin.' }, 403)
      }
    } else if (fetchSite === 'cross-site' || fetchSite === 'same-site') {
      return c.json({ error: 'This request came from an untrusted origin.' }, 403)
    }
  }
  await next()
})

app.use(
  '/api/*',
  bodyLimit({
    maxSize: 64 * 1024,
    onError: (c) => c.json({ error: 'Request is too large.' }, 413),
  }),
)

// Attach the signed-in user, when a valid session cookie is present.
app.use('/api/*', async (c, next) => {
  c.set('user', null)
  const token = getCookie(c, COOKIE_NAME)
  if (token) {
    const sessionId = await sha256Hex(token)
    const row = await c.env.DB.prepare(
      `SELECT u.id, u.name, u.email
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`,
    )
      .bind(sessionId, Date.now())
      .first<PublicUser>()
    if (row) c.set('user', row)
  }
  await next()
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function encodeBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function decodeBase64(value: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(value)
    const bytes = new Uint8Array(new ArrayBuffer(binary.length))
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

function toBase64Url(bytes: Uint8Array): string {
  return encodeBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function newId(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return `${prefix}_${toBase64Url(bytes)}`
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  )
  return `pbkdf2$${PBKDF2_ITERATIONS}$${encodeBase64(salt)}$${encodeBase64(new Uint8Array(bits))}`
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false
  const iterations = Number(parts[1])
  const salt = decodeBase64(parts[2])
  const expected = decodeBase64(parts[3])
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 1_000_000 || !salt || !expected) return false
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, expected.length * 8),
  )
  if (bits.length !== expected.length) return false
  let difference = 0
  for (let i = 0; i < bits.length; i += 1) difference |= bits[i] ^ expected[i]
  return difference === 0
}

// A real hash used to keep login timing similar when the email is unknown.
const DUMMY_HASH =
  'pbkdf2$100000$ieCGTUbwMiVlg5s+qs/IPQ==$FmoEkJ2SDU0ske6I/rS0E9z3AfMz2HiYaexk3Ah/wuw='

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function normalizeName(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
}

async function readObject(c: Context<AppEnv>): Promise<Record<string, unknown> | null> {
  try {
    const body = await c.req.json()
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>
    return null
  } catch {
    return null
  }
}

function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function deriveExcerpt(content: string): string {
  const plain = stripMarkdown(content)
  if (plain.length <= 160) return plain
  const cut = plain.slice(0, 157)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut.slice(0, lastSpace > 100 ? lastSpace : 157).replace(/[,.;:\s]+$/, '')}…`
}

function readingMinutes(content: string): number {
  const words = stripMarkdown(content).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 220))
}

function normalizeTags(value: unknown): { tags?: string[]; error?: string } {
  if (value === undefined || value === null) return { tags: [] }
  if (!Array.isArray(value)) return { error: 'Tags must be a list.' }
  const seen = new Set<string>()
  const tags: string[] = []
  for (const raw of value) {
    if (typeof raw !== 'string') return { error: 'Each tag must be text.' }
    const tag = raw.trim().replace(/^#+/, '').replace(/\s+/g, ' ')
    if (!tag) continue
    if (tag.length > 24) return { error: 'Each tag must be 24 characters or fewer.' }
    const key = tag.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      tags.push(tag)
    }
  }
  if (tags.length > 4) return { error: 'Add up to 4 tags.' }
  return { tags }
}

type PostInput = {
  title: string
  excerpt: string
  content: string
  tags: string[]
  minutes: number
}

function validatePost(body: Record<string, unknown> | null): { value?: PostInput; error?: string; field?: string } {
  if (!body) return { error: 'Send a valid JSON body.', field: 'body' }
  const title = typeof body.title === 'string' ? body.title.trim().replace(/\s+/g, ' ') : ''
  if (title.length < 3) return { error: 'Give your story a title of at least 3 characters.', field: 'title' }
  if (title.length > 120) return { error: 'Keep the title to 120 characters or fewer.', field: 'title' }

  const content = typeof body.content === 'string' ? body.content.replace(/\r\n/g, '\n').trim() : ''
  if (content.length < 20) return { error: 'Write at least 20 characters before you publish.', field: 'content' }
  if (content.length > 30_000) return { error: 'Keep the story to 30,000 characters or fewer.', field: 'content' }

  const rawExcerpt = typeof body.excerpt === 'string' ? body.excerpt.trim().replace(/\s+/g, ' ') : ''
  if (rawExcerpt.length > 240) return { error: 'Keep the short description to 240 characters or fewer.', field: 'excerpt' }
  if (rawExcerpt && rawExcerpt.length < 10) {
    return { error: 'Make the short description a little longer, or leave it empty.', field: 'excerpt' }
  }

  const tagResult = normalizeTags(body.tags)
  if (tagResult.error) return { error: tagResult.error, field: 'tags' }

  return {
    value: {
      title,
      content,
      excerpt: rawExcerpt || deriveExcerpt(content),
      tags: tagResult.tags ?? [],
      minutes: readingMinutes(content),
    },
  }
}

function parseTags(value: string): string[] {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((tag): tag is string => typeof tag === 'string') : []
  } catch {
    return []
  }
}

function mapPost(row: PostRow) {
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    tags: parseTags(row.tags),
    coverImage: row.coverImage,
    readingMinutes: row.readingMinutes,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt),
    author: { id: row.authorId, name: row.authorName },
    commentCount: Number(row.commentCount),
  }
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

async function getPost(db: D1Database, id: string) {
  const row = await db.prepare(`${POST_SELECT} WHERE p.id = ?`).bind(id).first<PostRow>()
  return row ? mapPost(row) : null
}

async function getComment(db: D1Database, id: string) {
  const row = await db
    .prepare(
      `SELECT c.id, c.post_id AS "postId", c.content, c.created_at AS "createdAt",
              u.id AS "authorId", u.name AS "authorName"
       FROM comments c JOIN users u ON u.id = c.author_id
       WHERE c.id = ?`,
    )
    .bind(id)
    .first<CommentRow>()
  return row ? mapComment(row) : null
}

function mapComment(row: CommentRow) {
  return {
    id: row.id,
    content: row.content,
    createdAt: Number(row.createdAt),
    author: { id: row.authorId, name: row.authorName },
  }
}

function isSecureRequest(url: string): boolean {
  return new URL(url).protocol === 'https:'
}

async function startSession(c: Context<AppEnv>, userId: string) {
  const token = toBase64Url(crypto.getRandomValues(new Uint8Array(32)))
  const now = Date.now()
  const expiresAt = now + SESSION_DAYS * 24 * 60 * 60 * 1000
  await c.env.DB.prepare('INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256Hex(token), userId, expiresAt, now)
    .run()
  setCookie(c, COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c.req.url),
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------

app.get('/api/health', (c) => c.json({ ok: true }))

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

app.post('/api/auth/register', async (c) => {
  const body = await readObject(c)
  if (!body) return c.json({ error: 'Send a valid JSON body.' }, 400)

  const name = normalizeName(body.name)
  const email = normalizeEmail(body.email)
  const password = typeof body.password === 'string' ? body.password : ''

  if (name.length < 2) return c.json({ error: 'Enter your name (at least 2 characters).', field: 'name' }, 422)
  if (name.length > 40) return c.json({ error: 'Keep your name to 40 characters or fewer.', field: 'name' }, 422)
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return c.json({ error: 'Enter a valid email address.', field: 'email' }, 422)
  }
  if (password.length < 8) return c.json({ error: 'Use at least 8 characters for your password.', field: 'password' }, 422)
  if (password.length > 128) return c.json({ error: 'Use 128 characters or fewer for your password.', field: 'password' }, 422)

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first<{ id: string }>()
  if (existing) return c.json({ error: 'An account with this email already exists.', field: 'email' }, 409)

  const user: PublicUser = { id: newId('u'), name, email }
  try {
    await c.env.DB.prepare('INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(user.id, user.name, user.email, await hashPassword(password), Date.now())
      .run()
  } catch {
    return c.json({ error: 'An account with this email already exists.', field: 'email' }, 409)
  }

  await startSession(c, user.id)
  return c.json({ user }, 201)
})

app.post('/api/auth/login', async (c) => {
  const body = await readObject(c)
  if (!body) return c.json({ error: 'Send a valid JSON body.' }, 400)

  const email = normalizeEmail(body.email)
  const password = typeof body.password === 'string' ? body.password : ''
  if (!email || !password) return c.json({ error: 'Enter your email and password.' }, 422)

  const row = await c.env.DB.prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>()

  const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH)
  if (!row || !valid) return c.json({ error: 'Email or password is incorrect.' }, 401)

  await startSession(c, row.id)
  const user: PublicUser = { id: row.id, name: row.name, email: row.email }
  return c.json({ user })
})

app.post('/api/auth/logout', async (c) => {
  const token = getCookie(c, COOKIE_NAME)
  if (token) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha256Hex(token)).run()
  }
  deleteCookie(c, COOKIE_NAME, { path: '/', secure: isSecureRequest(c.req.url) })
  return c.json({ ok: true })
})

app.get('/api/auth/me', (c) => c.json({ user: c.get('user') }))

// ---------------------------------------------------------------------------
// Posts
// ---------------------------------------------------------------------------

app.get('/api/posts', async (c) => {
  const user = c.get('user')
  const mine = c.req.query('mine') === '1'
  if (mine && !user) return c.json({ error: 'Sign in to see your stories.' }, 401)

  const q = (c.req.query('q') ?? '').trim().slice(0, 80)
  const tag = (c.req.query('tag') ?? '').trim().slice(0, 24)

  const where: string[] = []
  const binds: unknown[] = []

  if (mine && user) {
    where.push('p.author_id = ?')
    binds.push(user.id)
  }
  if (q) {
    const like = `%${escapeLike(q)}%`
    where.push(
      "(p.title LIKE ? ESCAPE '\\' OR p.excerpt LIKE ? ESCAPE '\\' OR p.content LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\')",
    )
    binds.push(like, like, like, like)
  }
  if (tag) {
    where.push('EXISTS (SELECT 1 FROM json_each(p.tags) t WHERE lower(t.value) = lower(?))')
    binds.push(tag)
  }

  const sql = `${POST_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY p.created_at DESC LIMIT 60`
  const result = await c.env.DB.prepare(sql)
    .bind(...binds)
    .all<PostRow>()

  return c.json({ posts: result.results.map(mapPost) })
})

app.get('/api/tags', async (c) => {
  const result = await c.env.DB.prepare(
    `SELECT MIN(t.value) AS tag, COUNT(DISTINCT p.id) AS count
     FROM posts p, json_each(p.tags) t
     GROUP BY lower(t.value)
     ORDER BY count DESC, tag ASC`,
  ).all<{ tag: string; count: number }>()
  return c.json({ tags: result.results.map((row) => ({ tag: row.tag, count: Number(row.count) })) })
})

app.post('/api/posts', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Sign in to publish a story.' }, 401)

  const body = await readObject(c)
  const checked = validatePost(body)
  if (!checked.value) return c.json({ error: checked.error, field: checked.field }, 422)
  const input = checked.value

  const id = newId('p')
  const now = Date.now()
  await c.env.DB.prepare(
    `INSERT INTO posts (id, author_id, title, excerpt, content, tags, cover_image, reading_minutes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
  )
    .bind(id, user.id, input.title, input.excerpt, input.content, JSON.stringify(input.tags), input.minutes, now, now)
    .run()

  const post = await getPost(c.env.DB, id)
  return c.json({ post }, 201)
})

app.get('/api/posts/:id', async (c) => {
  const post = await getPost(c.env.DB, c.req.param('id'))
  if (!post) return c.json({ error: 'Story not found.' }, 404)
  return c.json({ post })
})

app.put('/api/posts/:id', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Sign in to edit this story.' }, 401)

  const id = c.req.param('id')
  const existing = await c.env.DB.prepare('SELECT author_id FROM posts WHERE id = ?').bind(id).first<{ author_id: string }>()
  if (!existing) return c.json({ error: 'Story not found.' }, 404)
  if (existing.author_id !== user.id) return c.json({ error: 'You can only edit your own stories.' }, 403)

  const body = await readObject(c)
  const checked = validatePost(body)
  if (!checked.value) return c.json({ error: checked.error, field: checked.field }, 422)
  const input = checked.value

  await c.env.DB.prepare(
    `UPDATE posts SET title = ?, excerpt = ?, content = ?, tags = ?, reading_minutes = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(input.title, input.excerpt, input.content, JSON.stringify(input.tags), input.minutes, Date.now(), id)
    .run()

  const post = await getPost(c.env.DB, id)
  return c.json({ post })
})

app.delete('/api/posts/:id', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Sign in to delete this story.' }, 401)

  const id = c.req.param('id')
  const existing = await c.env.DB.prepare('SELECT author_id FROM posts WHERE id = ?').bind(id).first<{ author_id: string }>()
  if (!existing) return c.json({ error: 'Story not found.' }, 404)
  if (existing.author_id !== user.id) return c.json({ error: 'You can only delete your own stories.' }, 403)

  await c.env.DB.prepare('DELETE FROM comments WHERE post_id = ?').bind(id).run()
  await c.env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(id).run()
  return c.json({ ok: true })
})

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

app.get('/api/posts/:id/comments', async (c) => {
  const postId = c.req.param('id')
  const post = await c.env.DB.prepare('SELECT id FROM posts WHERE id = ?').bind(postId).first<{ id: string }>()
  if (!post) return c.json({ error: 'Story not found.' }, 404)

  const result = await c.env.DB.prepare(
    `SELECT c.id, c.content, c.created_at AS "createdAt", u.id AS "authorId", u.name AS "authorName"
     FROM comments c JOIN users u ON u.id = c.author_id
     WHERE c.post_id = ?
     ORDER BY c.created_at ASC`,
  )
    .bind(postId)
    .all<CommentRow>()

  return c.json({ comments: result.results.map(mapComment) })
})

app.post('/api/posts/:id/comments', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Sign in to join the conversation.' }, 401)

  const postId = c.req.param('id')
  const post = await c.env.DB.prepare('SELECT id FROM posts WHERE id = ?').bind(postId).first<{ id: string }>()
  if (!post) return c.json({ error: 'Story not found.' }, 404)

  const body = await readObject(c)
  if (!body) return c.json({ error: 'Send a valid JSON body.' }, 400)
  const content = typeof body.content === 'string' ? body.content.trim() : ''
  if (!content) return c.json({ error: 'Write a comment first.', field: 'content' }, 422)
  if (content.length > 1000) return c.json({ error: 'Keep comments to 1,000 characters or fewer.', field: 'content' }, 422)

  const id = newId('c')
  await c.env.DB.prepare('INSERT INTO comments (id, post_id, author_id, content, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(id, postId, user.id, content, Date.now())
    .run()

  const comment = await getComment(c.env.DB, id)
  return c.json({ comment }, 201)
})

app.delete('/api/comments/:id', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Sign in to delete this comment.' }, 401)

  const id = c.req.param('id')
  const existing = await c.env.DB.prepare(
    `SELECT c.author_id, p.author_id AS post_author_id
     FROM comments c JOIN posts p ON p.id = c.post_id
     WHERE c.id = ?`,
  )
    .bind(id)
    .first<{ author_id: string; post_author_id: string }>()
  if (!existing) return c.json({ error: 'Comment not found.' }, 404)
  if (existing.author_id !== user.id && existing.post_author_id !== user.id) {
    return c.json({ error: 'You can only delete your own comments.' }, 403)
  }

  await c.env.DB.prepare('DELETE FROM comments WHERE id = ?').bind(id).run()
  return c.json({ ok: true })
})

// ---------------------------------------------------------------------------
// Fallbacks
// ---------------------------------------------------------------------------

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404))

app.onError((error, c) => {
  console.error('Unhandled API error', error)
  return c.json({ error: 'Something went wrong on our side. Please try again.' }, 500)
})

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app
