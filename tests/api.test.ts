import { describe, expect, test } from 'bun:test'
import { Database } from 'bun:sqlite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import app from '../src/worker/index'

// A small D1-shaped adapter over Bun's in-memory SQLite. It runs the real
// migrations and seed data, so these tests exercise the same SQL as the Worker.

type Row = Record<string, unknown>

class StatementAdapter {
  private values: unknown[] = []

  constructor(private readonly stmt: ReturnType<Database['prepare']>) {}

  bind(...values: unknown[]) {
    this.values = values
    return this
  }

  async first<T = Row>(): Promise<T | null> {
    const row = this.stmt.get(...(this.values as never[])) as Row | null
    return (row ?? null) as T | null
  }

  async all<T = Row>() {
    const results = this.stmt.all(...(this.values as never[])) as Row[]
    return { results: results as T[], success: true, meta: {} }
  }

  async run() {
    const result = this.stmt.run(...(this.values as never[]))
    return {
      success: true,
      results: [],
      meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid) },
    }
  }
}

class D1Adapter {
  private readonly db: Database

  constructor() {
    this.db = new Database(':memory:')
    this.db.exec('PRAGMA foreign_keys = ON')
    const dir = new URL('../migrations', import.meta.url).pathname
    const files = readdirSync(dir)
      .filter((name) => name.endsWith('.sql'))
      .sort()
    for (const file of files) this.db.exec(readFileSync(join(dir, file), 'utf8'))
  }

  prepare(query: string) {
    return new StatementAdapter(this.db.prepare(query))
  }

  async batch(statements: StatementAdapter[]) {
    const results = []
    for (const statement of statements) results.push(await statement.run())
    return results
  }

  async exec(query: string) {
    this.db.exec(query)
    return { count: 1, duration: 0 }
  }
}

type Call = (path: string, init?: RequestInit) => Promise<Response>

function setup() {
  const db = new D1Adapter()
  const env = {
    DB: db as unknown as D1Database,
    ASSETS: { fetch: async () => new Response('asset') } as unknown as Fetcher,
  }
  const call: Call = (path, init) => app.request(`https://margin.test${path}`, init, env)
  return { call, db }
}

async function body<T = Record<string, any>>(response: Response): Promise<T> {
  return (await response.json()) as T
}

function jsonInit(method: string, payload: unknown, cookie?: string, extraHeaders: Record<string, string> = {}): RequestInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...extraHeaders }
  if (cookie) headers.Cookie = cookie
  return { method, headers, body: typeof payload === 'string' ? payload : JSON.stringify(payload) }
}

async function register(call: Call, name: string, email: string, password = 'password123') {
  const response = await call('/api/auth/register', jsonInit('POST', { name, email, password }))
  expect(response.status).toBe(201)
  const cookie = response.headers.get('set-cookie')?.split(';')[0] ?? ''
  expect(cookie).toStartWith('margin_session=')
  const data = await body<{ user: { id: string; name: string; email: string } }>(response)
  return { cookie, user: data.user }
}

async function createPost(call: Call, cookie: string, overrides: Record<string, unknown> = {}) {
  return call(
    '/api/posts',
    jsonInit(
      'POST',
      {
        title: 'A small test story',
        excerpt: 'A short description for readers who are browsing.',
        content: 'This is a complete paragraph with enough words to publish as a story on Margin.',
        tags: ['Writing'],
        ...overrides,
      },
      cookie,
    ),
  )
}

describe('public reading endpoints and seed data', () => {
  test('serves seeded stories, tags, single stories, and comments', async () => {
    const { call } = setup()

    const health = await call('/api/health')
    expect(health.status).toBe(200)
    expect(await body(health)).toEqual({ ok: true })

    const listed = await call('/api/posts')
    expect(listed.status).toBe(200)
    const { posts } = await body<{ posts: any[] }>(listed)
    expect(posts.length).toBe(8)
    expect(posts[0].id).toBe('p_notebook')
    expect(posts[0].author.name).toBe('Maya Chen')
    expect(posts[0].commentCount).toBe(3)
    expect(posts[0].readingMinutes).toBe(4)
    expect(Array.isArray(posts[0].tags)).toBe(true)
    expect(posts.some((post) => post.id === 'p_ocean')).toBe(true)

    const tags = await body<{ tags: { tag: string; count: number }[] }>(await call('/api/tags'))
    expect(tags.tags.find((item) => item.tag === 'Culture')?.count).toBe(3)
    expect(tags.tags.find((item) => item.tag === 'Writing')?.count).toBe(2)
    expect(tags.tags.length).toBeGreaterThan(5)

    const engineering = await body<{ posts: any[] }>(await call('/api/posts?tag=engineering'))
    expect(engineering.posts.map((post) => post.id)).toEqual(['p_software', 'p_ocean'])

    const search = await body<{ posts: any[] }>(await call('/api/posts?q=bookstore'))
    expect(search.posts.map((post) => post.id)).toEqual(['p_bookstore'])

    const byAuthor = await body<{ posts: any[] }>(await call('/api/posts?q=Maya'))
    expect(byAuthor.posts.length).toBe(2)
    expect(byAuthor.posts.every((post) => post.author.name === 'Maya Chen')).toBe(true)

    const combined = await body<{ posts: any[] }>(await call('/api/posts?tag=Writing&q=letters'))
    expect(combined.posts.map((post) => post.id)).toEqual(['p_letters'])

    const single = await call('/api/posts/p_notebook')
    expect(single.status).toBe(200)
    const { post } = await body<{ post: any }>(single)
    expect(post.content).toContain('## Lower the bar')
    expect(post).not.toHaveProperty('password_hash')

    const comments = await body<{ comments: any[] }>(await call('/api/posts/p_notebook/comments'))
    expect(comments.comments.length).toBe(3)
    expect(comments.comments[0].author.name).toBe('Jonas Reed')

    expect((await call('/api/posts/missing')).status).toBe(404)
    expect((await call('/api/posts/missing/comments')).status).toBe(404)
  })
})

describe('authentication', () => {
  test('registers, keeps a session, logs out, and signs back in', async () => {
    const { call } = setup()
    const email = 'Writer@Example.com'

    const registered = await call('/api/auth/register', jsonInit('POST', { name: '  Ada   Lovelace ', email, password: 'password123' }))
    expect(registered.status).toBe(201)
    const setCookie = registered.headers.get('set-cookie') ?? ''
    expect(setCookie).toContain('HttpOnly')
    expect(setCookie).toContain('SameSite=Lax')
    expect(setCookie).toContain('Secure')
    const cookie = setCookie.split(';')[0]
    const registration = await body<{ user: any }>(registered)
    expect(registration.user).toEqual({ id: registration.user.id, name: 'Ada Lovelace', email: 'writer@example.com' })
    expect(JSON.stringify(registration)).not.toContain('password')

    const me = await body<{ user: any }>(await call('/api/auth/me', { headers: { Cookie: cookie } }))
    expect(me.user.email).toBe('writer@example.com')
    expect((await body<{ user: any }>(await call('/api/auth/me'))).user).toBeNull()

    const duplicate = await call('/api/auth/register', jsonInit('POST', { name: 'Another Ada', email: 'WRITER@example.com', password: 'password123' }))
    expect(duplicate.status).toBe(409)
    expect((await body(duplicate)).field).toBe('email')

    const wrong = await call('/api/auth/login', jsonInit('POST', { email: 'writer@example.com', password: 'not-the-password' }))
    expect(wrong.status).toBe(401)
    expect((await body(wrong)).error).toBe('Email or password is incorrect.')

    const unknown = await call('/api/auth/login', jsonInit('POST', { email: 'nobody@example.com', password: 'password123' }))
    expect(unknown.status).toBe(401)
    expect((await body(unknown)).error).toBe('Email or password is incorrect.')

    const login = await call('/api/auth/login', jsonInit('POST', { email: 'WRITER@example.com', password: 'password123' }))
    expect(login.status).toBe(200)
    const loginCookie = login.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect(loginCookie).toStartWith('margin_session=')
    expect(loginCookie).not.toBe(cookie)
    expect((await body(login)).user.email).toBe('writer@example.com')

    const logout = await call('/api/auth/logout', jsonInit('POST', {}, loginCookie))
    expect(logout.status).toBe(200)
    expect((await body<{ user: any }>(await call('/api/auth/me', { headers: { Cookie: loginCookie } }))).user).toBeNull()
    // The older session was revoked separately and is still valid until logout.
    expect((await body<{ user: any }>(await call('/api/auth/me', { headers: { Cookie: cookie } }))).user.email).toBe('writer@example.com')
  })

  test('demo account signs in and malformed auth input returns JSON errors', async () => {
    const { call } = setup()

    const demo = await call('/api/auth/login', jsonInit('POST', { email: 'demo@margin.blog', password: 'demo1234' }))
    expect(demo.status).toBe(200)
    expect((await body(demo)).user.name).toBe('Alex Morgan')

    for (const payload of ['null', '[]', '{}', '{', '{"email": {}}']) {
      for (const route of ['/api/auth/register', '/api/auth/login']) {
        const response = await call(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload })
        expect(response.status).toBeGreaterThanOrEqual(400)
        expect(response.status).toBeLessThan(500)
        expect(typeof (await body(response)).error).toBe('string')
      }
    }

    const short = await call('/api/auth/register', jsonInit('POST', { name: 'A', email: 'bad', password: '123' }))
    expect(short.status).toBe(422)
    expect((await body(short)).error).toBeString()

    const badEmail = await call('/api/auth/register', jsonInit('POST', { name: 'Ada', email: 'not-an-email', password: 'password123' }))
    expect(badEmail.status).toBe(422)
    expect((await body(badEmail)).field).toBe('email')

    const shortPassword = await call('/api/auth/register', jsonInit('POST', { name: 'Ada', email: 'ada@example.com', password: 'short' }))
    expect(shortPassword.status).toBe(422)
    expect((await body(shortPassword)).field).toBe('password')
  })
})

describe('posts and comments', () => {
  test('enforces ownership, validates input, and cascades deletes', async () => {
    const { call } = setup()
    const ada = await register(call, 'Ada Lovelace', 'ada@example.com')
    const grace = await register(call, 'Grace Hopper', 'grace@example.com')

    expect((await call('/api/posts', jsonInit('POST', { title: 'No session', content: 'This should not be created.' }))).status).toBe(401)

    const shortTitle = await createPost(call, ada.cookie, { title: 'Hi' })
    expect(shortTitle.status).toBe(422)
    expect((await body(shortTitle)).field).toBe('title')

    const shortContent = await createPost(call, ada.cookie, { content: 'Too short' })
    expect(shortContent.status).toBe(422)
    expect((await body(shortContent)).field).toBe('content')

    const tooManyTags = await createPost(call, ada.cookie, { tags: ['One', 'Two', 'Three', 'Four', 'Five'] })
    expect(tooManyTags.status).toBe(422)
    expect((await body(tooManyTags)).field).toBe('tags')

    const created = await createPost(call, ada.cookie, {
      excerpt: '',
      tags: ['Writing', 'writing', 'Notes'],
    })
    expect(created.status).toBe(201)
    const { post } = await body<{ post: any }>(created)
    expect(post.author).toEqual({ id: ada.user.id, name: 'Ada Lovelace' })
    expect(post.tags).toEqual(['Writing', 'Notes'])
    expect(post.excerpt).toBe('This is a complete paragraph with enough words to publish as a story on Margin.')
    expect(post.commentCount).toBe(0)
    expect(post.coverImage).toBeNull()
    expect(post.readingMinutes).toBe(1)

    const mine = await body<{ posts: any[] }>(await call('/api/posts?mine=1', { headers: { Cookie: ada.cookie } }))
    expect(mine.posts.map((item) => item.id)).toEqual([post.id])
    expect((await call('/api/posts?mine=1')).status).toBe(401)

    const forbiddenEdit = await call(`/api/posts/${post.id}`, jsonInit('PUT', { title: 'Hijacked title', content: 'This content is long enough to pass the checks.' }, grace.cookie))
    expect(forbiddenEdit.status).toBe(403)
    expect((await call(`/api/posts/${post.id}`, jsonInit('DELETE', {}, grace.cookie))).status).toBe(403)

    const updated = await call(
      `/api/posts/${post.id}`,
      jsonInit(
        'PUT',
        {
          title: 'A revised test story',
          excerpt: 'A fresh description after the edit.',
          content: 'The story has changed. This replacement paragraph is comfortably long enough to publish.',
          tags: ['Engineering', 'Notes'],
        },
        ada.cookie,
      ),
    )
    expect(updated.status).toBe(200)
    const revised = (await body<{ post: any }>(updated)).post
    expect(revised.title).toBe('A revised test story')
    expect(revised.tags).toEqual(['Engineering', 'Notes'])
    expect(revised.readingMinutes).toBe(1)
    expect(revised.updatedAt).toBeGreaterThanOrEqual(revised.createdAt)

    expect((await call('/api/posts/does-not-exist', jsonInit('PUT', { title: 'Missing story', content: 'This content is long enough to pass the checks.' }, ada.cookie))).status).toBe(404)

    // Comments
    expect((await call(`/api/posts/${post.id}/comments`, jsonInit('POST', { content: 'No session here.' }))).status).toBe(401)
    expect((await call('/api/posts/missing/comments', jsonInit('POST', { content: 'Missing post.' }, ada.cookie))).status).toBe(404)
    expect((await call(`/api/posts/${post.id}/comments`, jsonInit('POST', { content: '   ' }, grace.cookie))).status).toBe(422)
    expect((await call(`/api/posts/${post.id}/comments`, jsonInit('POST', { content: 'x'.repeat(1001) }, grace.cookie))).status).toBe(422)

    const graceComment = await call(`/api/posts/${post.id}/comments`, jsonInit('POST', { content: 'A thoughtful note from Grace.' }, grace.cookie))
    expect(graceComment.status).toBe(201)
    const comment = (await body<{ comment: any }>(graceComment)).comment
    expect(comment.author).toEqual({ id: grace.user.id, name: 'Grace Hopper' })
    const adaComment = (await body<{ comment: any }>(await call(`/api/posts/${post.id}/comments`, jsonInit('POST', { content: 'Thank you, Grace!' }, ada.cookie)))).comment

    const listed = await body<{ comments: any[] }>(await call(`/api/posts/${post.id}/comments`))
    expect(listed.comments.map((item) => item.id)).toEqual([comment.id, adaComment.id])
    expect((await body<{ post: any }>(await call(`/api/posts/${post.id}`))).post.commentCount).toBe(2)

    // A reader cannot delete someone else's comment.
    expect((await call(`/api/comments/${adaComment.id}`, jsonInit('DELETE', {}, grace.cookie))).status).toBe(403)
    // The story author can moderate comments on their own story.
    expect((await call(`/api/comments/${comment.id}`, jsonInit('DELETE', {}, ada.cookie))).status).toBe(200)
    // A reader can delete their own comment.
    expect((await call(`/api/comments/${adaComment.id}`, jsonInit('DELETE', {}, ada.cookie))).status).toBe(200)
    expect((await call(`/api/comments/${adaComment.id}`, jsonInit('DELETE', {}, ada.cookie))).status).toBe(404)
    expect((await body<{ comments: any[] }>(await call(`/api/posts/${post.id}/comments`))).comments).toHaveLength(0)

    // Deleting the story removes it and its comments.
    await call(`/api/posts/${post.id}/comments`, jsonInit('POST', { content: 'One last note.' }, grace.cookie))
    expect((await call(`/api/posts/${post.id}`, jsonInit('DELETE', {}, ada.cookie))).status).toBe(200)
    expect((await call(`/api/posts/${post.id}`)).status).toBe(404)
    expect((await call(`/api/posts/${post.id}/comments`)).status).toBe(404)
  })
})

describe('request hardening', () => {
  test('rejects cross-site writes and oversized bodies, and keeps API fallbacks JSON', async () => {
    const { call } = setup()
    const ada = await register(call, 'Ada Lovelace', 'ada@example.com')
    const payload = {
      title: 'Origin checks',
      content: 'This content is long enough to publish and tests the origin check.',
      tags: [],
    }

    const evil = await call('/api/posts', jsonInit('POST', payload, ada.cookie, { Origin: 'https://evil.example' }))
    expect(evil.status).toBe(403)
    expect((await body(evil)).error).toBeString()

    const sameOrigin = await call('/api/posts', jsonInit('POST', payload, ada.cookie, { Origin: 'https://margin.test' }))
    expect(sameOrigin.status).toBe(201)

    // A preview proxy can make the browser's Origin host differ from the host
    // the Worker sees. A fetch the browser marks as same-origin is trusted.
    const proxied = await call('/api/posts', jsonInit('POST', payload, ada.cookie, { Origin: 'https://preview.example', 'Sec-Fetch-Site': 'same-origin' }))
    expect(proxied.status).toBe(201)

    const crossSiteMetadata = await call('/api/posts', jsonInit('POST', payload, ada.cookie, { 'Sec-Fetch-Site': 'cross-site' }))
    expect(crossSiteMetadata.status).toBe(403)
    expect((await body(crossSiteMetadata)).error).toBeString()

    const crossSiteOrigin = await call('/api/posts', jsonInit('POST', payload, ada.cookie, { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' }))
    expect(crossSiteOrigin.status).toBe(403)

    const oversized = await call('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ada.cookie },
      body: JSON.stringify({ ...payload, content: 'x'.repeat(70_000) }),
    })
    expect(oversized.status).toBe(413)
    expect((await body(oversized)).error).toBeString()

    for (const route of ['/api/missing', '/api/posts/a/b/c']) {
      const missing = await call(route)
      expect(missing.status).toBe(404)
      expect(missing.headers.get('content-type')).toContain('application/json')
      expect((await body(missing)).error).toBeString()
    }

    for (const raw of ['null', '[]', '{}', '{']) {
      const malformed = await call('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ada.cookie },
        body: raw,
      })
      expect(malformed.status).toBeGreaterThanOrEqual(400)
      expect(malformed.status).toBeLessThan(500)
      expect(typeof (await body(malformed)).error).toBe('string')
    }
  })
})
