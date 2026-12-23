export type User = {
  id: string
  name: string
  email: string
}

export type Author = {
  id: string
  name: string
}

export type Post = {
  id: string
  title: string
  excerpt: string
  content: string
  tags: string[]
  coverImage: string | null
  readingMinutes: number
  createdAt: number
  updatedAt: number
  author: Author
  commentCount: number
}

export type Comment = {
  id: string
  content: string
  createdAt: number
  author: Author
}

export type TagCount = {
  tag: string
  count: number
}

export type PostInput = {
  title: string
  excerpt: string
  content: string
  tags: string[]
}
