import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { Sidebar, Topbar } from './components/Shell'
import { AdminDataProvider } from './data/AdminData'
import ConversationsPage from './pages/Conversations'
import Dashboard from './pages/Dashboard'
import ModelsPage from './pages/Models'
import SettingsPage from './pages/Settings'
import UsersPage from './pages/Users'
import type { PageKey } from './types'

interface Toast {
  id: number
  message: string
}

function initialDark() {
  const saved = localStorage.getItem('nova-admin-theme')
  if (saved) return saved === 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export default function App() {
  const [page, setPage] = useState<PageKey>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dark, setDark] = useState(initialDark)
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((message: string) => {
    const id = Date.now() + Math.random()
    setToasts((previous) => [...previous, { id, message }].slice(-3))
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('nova-admin-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    if (toasts.length === 0) return
    const timer = window.setTimeout(() => {
      setToasts((previous) => previous.slice(1))
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [toasts])

  return (
    <AdminDataProvider>
      <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        page={page}
        onNavigate={setPage}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="lg:pl-64">
        <Topbar
          page={page}
          onMenu={() => setSidebarOpen(true)}
          dark={dark}
          onToggleDark={() => setDark((value) => !value)}
          onNavigate={setPage}
          onToast={showToast}
        />
        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8">
          {page === 'dashboard' && <Dashboard />}
          {page === 'users' && <UsersPage onToast={showToast} />}
          {page === 'conversations' && <ConversationsPage onToast={showToast} />}
          {page === 'models' && <ModelsPage onToast={showToast} />}
          {page === 'settings' && <SettingsPage onToast={showToast} />}
          <footer className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-400 dark:border-slate-800">
            Nova Admin · Connect a backend to load live data
          </footer>
        </main>
      </div>

      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(360px,calc(100vw-40px))] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <CheckCircle2 size={18} className="shrink-0 text-emerald-500" />
            <span className="flex-1 text-slate-700 dark:text-slate-200">
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() =>
                setToasts((previous) => previous.filter((item) => item.id !== toast.id))
              }
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
      </div>
    </AdminDataProvider>
  )
}
