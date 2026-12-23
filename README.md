# Margin — a blogging platform

A full-stack blogging platform with a warm, editorial interface. Readers can browse and search stories. Signed-in writers can publish, edit, and delete their own posts. Every story has a comment section.

The app is a React single-page front end served by a Hono API on a Cloudflare Worker. Blog data lives in Cloudflare D1 (SQLite).

## Features

- **Accounts:** register, sign in, sign out, and persistent sessions with an HttpOnly cookie.
- **Stories:** create, edit, and delete your own posts. Write in Markdown and preview before publishing.
- **Feed:** browse all stories, filter by tag, search, and open a "My stories" view.
- **Comments:** signed-in readers can comment and delete their own comments. Story authors can also remove comments on their stories.
- **API:** REST endpoints for auth, posts, tags, and comments, with input checks and ownership checks.
- **Design:** responsive layouts, illustrated covers, and automatic cover art for new posts.

## Run locally

```sh
bun install
bun run dev
```

`bun run dev` applies the local D1 migrations (schema + demo content), then starts Vite at `http://localhost:5173`. Data is stored under `.wrangler/state`.

Other scripts:

```sh
bun run typecheck  # TypeScript checks for the app and Worker
bun test tests     # API tests against an in-memory SQLite database
bun run build      # Worker bundle + static client in dist/
bun run db:migrate # Apply local migrations without starting the server
```

### Demo account

All seeded accounts use the password `demo1234`.

| Email | Name |
| --- | --- |
| `demo@margin.blog` | Alex Morgan |
| `maya@margin.blog` | Maya Chen |
| `jonas@margin.blog` | Jonas Reed |
| `priya@margin.blog` | Priya Nair |
| `theo@margin.blog` | Theo Laurent |

On the sign-in page, **Try the demo** signs in to `demo@margin.blog` in one click.

## How it is put together

```text
migrations/
  0001_init.sql       users, sessions, posts, comments
  0002_seed.sql       4 writers, demo account, 8 stories, 12 comments
src/
  worker/index.ts     Hono REST API on the Worker + asset fallback
  pages/              Home, PostPage, EditorPage, AuthPage, NotFound
  components/         Header, Footer, PostCard, PostCover, Avatar, dialogs
  context/Auth.tsx    session state for the front end
  lib/                API client, router, Markdown renderer, helpers
  styles.css          design tokens, buttons, fields, article typography
public/covers/        hand-built SVG cover illustrations
tests/api.test.ts     API tests using the real migrations
```

### Routes

| Page | Path |
| --- | --- |
| Discover | `/` |
| My stories | `/?mine=1` |
| Read a story | `/posts/:id` |
| Write a new story | `/write` |
| Edit a story | `/edit/:id` |
| Sign in / join | `/signin`, `/join` |

### API

Every endpoint returns JSON. Errors use `{ "error": "..." }` and may include `field`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | Health check |
| `POST` | `/api/auth/register` | — | Create an account and session |
| `POST` | `/api/auth/login` | — | Start a session |
| `POST` | `/api/auth/logout` | Cookie | End the current session |
| `GET` | `/api/auth/me` | Optional | Current user or `null` |
| `GET` | `/api/posts?q=&tag=&mine=1` | Optional | List/search stories |
| `GET` | `/api/tags` | — | Tags with story counts |
| `POST` | `/api/posts` | Yes | Publish a story |
| `GET` | `/api/posts/:id` | — | One story |
| `PUT` | `/api/posts/:id` | Author | Update a story |
| `DELETE` | `/api/posts/:id` | Author | Delete a story and its comments |
| `GET` | `/api/posts/:id/comments` | — | List comments |
| `POST` | `/api/posts/:id/comments` | Yes | Add a comment |
| `DELETE` | `/api/comments/:id` | Comment or story author | Delete a comment |

Post input: `{ title, excerpt?, content, tags? }`. `title` is 3–120 characters, `content` is 20–30,000 characters, `excerpt` is optional (up to 240), and `tags` holds up to 4 tags. When `excerpt` is empty, the server derives one from the opening of the story. Comments are 1–1,000 characters.

## Security notes

- Passwords are hashed with PBKDF2-SHA256 (100,000 iterations, a unique 16-byte salt) using Web Crypto. Plain passwords are never stored or returned.
- Sessions use a random 256-bit token in an `HttpOnly`, `SameSite=Lax` cookie. The database stores only the SHA-256 hash of the token. The cookie gets `Secure` on HTTPS.
- State-changing requests are checked with `Origin` and `Sec-Fetch-Site`. This rejects cross-site writes and still works behind a preview proxy that rewrites the host.
- Every query uses bound parameters. Markdown is rendered to React elements without injecting HTML, and links must use `http(s)`, `mailto`, or a same-site path.
- Request bodies are limited to 64 KB, and every field has a server-side length check.

## Deploying with D1

`wrangler.jsonc` defines a D1 binding named `DB` and a placeholder `database_id`. To deploy on your own Cloudflare account:

1. Create a database: `bunx wrangler d1 create margin-db`.
2. Put the returned `database_id` into `wrangler.jsonc`.
3. Apply the migrations remotely: `bunx wrangler d1 migrations apply margin-db --remote`.
4. Build and deploy the Worker with your normal Cloudflare workflow, or use Freebuff Sites with `deploy.json` if it has a D1 binding for this database.

For Freebuff Sites, verify that the deployment has the `DB` D1 binding; the local preview uses the local D1 database and does not prove the remote binding.
