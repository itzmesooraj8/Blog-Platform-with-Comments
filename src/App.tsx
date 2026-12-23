import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { AuthProvider } from './context/Auth'
import { RouterProvider, useRouter } from './lib/router'
import { AuthPage } from './pages/AuthPage'
import { EditorPage } from './pages/EditorPage'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { PostPage } from './pages/PostPage'

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function Routes() {
  const { pathname } = useRouter()
  const segments = pathname.split('/').filter(Boolean).map(safeDecode)

  let page: React.ReactNode
  if (segments.length === 0) {
    page = <Home key="home" />
  } else if (segments.length === 1 && segments[0] === 'signin') {
    page = <AuthPage key="signin" mode="signin" />
  } else if (segments.length === 1 && segments[0] === 'join') {
    page = <AuthPage key="join" mode="join" />
  } else if (segments.length === 1 && segments[0] === 'write') {
    page = <EditorPage key="write" mode="create" />
  } else if (segments.length === 2 && segments[0] === 'edit') {
    page = <EditorPage key={`edit-${segments[1]}`} mode="edit" id={segments[1]} />
  } else if (segments.length === 2 && segments[0] === 'posts') {
    page = <PostPage key={`post-${segments[1]}`} id={segments[1]} />
  } else {
    page = <NotFound key="not-found" />
  }

  return <>{page}</>
}

export function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Routes />
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </RouterProvider>
  )
}
