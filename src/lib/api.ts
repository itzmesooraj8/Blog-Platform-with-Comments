import type { Comment, Post, PostInput, TagCount, User } from './types'

export class ApiError extends Error {
  status: number
  field?: string

  constructor(message: string, status: number, field?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const init: RequestInit = {
    method: options.method ?? 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  }
  if (options.body !== undefined) {
    init.headers = { ...init.headers, 'Content-Type': 'application/json' }
    init.body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(`/api${path}`, init)
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }

  let payload: Record<string, unknown> | null = null
  try {
    payload = (await response.json()) as Record<string, unknown>
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message = typeof payload?.error === 'string' ? payload.error : 'Something went wrong. Please try again.'
    const field = typeof payload?.field === 'string' ? payload.field : undefined
    throw new ApiError(message, response.status, field)
  }

  return payload as T
}

export const api = {
  me: () => request<{ user: User | null }>('/auth/me'),

  register: (input: { name: string; email: string; password: string }) =>
    request<{ user: User }>('/auth/register', { method: 'POST', body: input }),

  login: (input: { email: string; password: string }) =>
    request<{ user: User }>('/auth/login', { method: 'POST', body: input }),

  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST', body: {} }),

  getPosts: (params: { q?: string; tag?: string; mine?: boolean } = {}) => {
    const query = new URLSearchParams()
    if (params.q) query.set('q', params.q)
    if (params.tag) query.set('tag', params.tag)
    if (params.mine) query.set('mine', '1')
    const suffix = query.toString()
    return request<{ posts: Post[] }>(`/posts${suffix ? `?${suffix}` : ''}`)
  },

  getTags: () => request<{ tags: TagCount[] }>('/tags'),

  getPost: (id: string) => request<{ post: Post }>(`/posts/${encodeURIComponent(id)}`),

  createPost: (input: PostInput) => request<{ post: Post }>('/posts', { method: 'POST', body: input }),

  updatePost: (id: string, input: PostInput) =>
    request<{ post: Post }>(`/posts/${encodeURIComponent(id)}`, { method: 'PUT', body: input }),

  deletePost: (id: string) =>
    request<{ ok: boolean }>(`/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getComments: (postId: string) =>
    request<{ comments: Comment[] }>(`/posts/${encodeURIComponent(postId)}/comments`),

  addComment: (postId: string, content: string) =>
    request<{ comment: Comment }>(`/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      body: { content },
    }),

  deleteComment: (commentId: string) =>
    request<{ ok: boolean }>(`/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' }),
}
