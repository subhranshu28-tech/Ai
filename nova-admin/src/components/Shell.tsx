import { useMemo, useState } from 'react'
import {
  Bell,
  Bot,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  Moon,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { conversations, users } from '../data/store'
import type { PageKey } from '../types'
import { Avatar } from './ui'

const navItems: { key: PageKey; label: string; icon: LucideIcon }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'users', label: 'Users', icon: Users },
  { key: 'conversations', label: 'Conversations', icon: MessagesSquare },
  { key: 'models', label: 'Models & providers', icon: Bot },
  { key: 'settings', label: 'Settings', icon: Settings },
]

const pageTitles: Record<PageKey, string> = {
  dashboard: 'Dashboard',
  users: 'Users',
  conversations: 'Conversations',
  models: 'Models & providers',
  settings: 'Settings',
}

export function Sidebar({
  page,
  onNavigate,
  open,
  onClose,
}: {
  page: PageKey
  onNavigate: (page: PageKey) => void
  open: boolean
  onClose: () => void
}) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25">
            <Bot size={19} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Nova Admin
            </p>
            <p className="text-[11px] text-slate-400">AI Chat Console</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => {
            const active = page === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onNavigate(item.key)
                  onClose()
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <item.icon size={18} />
                <span className="flex-1 text-left">{item.label}</span>
                {active && <ChevronRight size={15} />}
              </button>
            )
          })}
        </nav>

        <div className="px-3 pb-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                No data connected
              </p>
            </div>
            <p className="mt-1 pl-4 text-[11px] text-slate-400">
              Connect an API to load live records
            </p>
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-xl px-2 py-2">
            <Avatar initials="AD" color="bg-indigo-500" size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                Administrator
              </p>
              <p className="truncate text-[11px] text-slate-400">Local console</p>
            </div>
            <LogOut size={15} className="text-slate-400" />
          </div>
        </div>
      </aside>
    </>
  )
}

export function Topbar({
  page,
  onMenu,
  dark,
  onToggleDark,
  onNavigate,
  onToast,
}: {
  page: PageKey
  onMenu: () => void
  dark: boolean
  onToggleDark: () => void
  onNavigate: (page: PageKey) => void
  onToast: (message: string) => void
}) {
  const [query, setQuery] = useState('')

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return [
      ...users
        .filter(
          (user) =>
            user.name.toLowerCase().includes(q) ||
            user.email.toLowerCase().includes(q),
        )
        .slice(0, 4)
        .map((user) => ({
          id: user.id,
          title: user.name,
          subtitle: `User · ${user.email}`,
          page: 'users' as PageKey,
        })),
      ...conversations
        .filter(
          (chat) =>
            chat.title.toLowerCase().includes(q) ||
            chat.model.toLowerCase().includes(q),
        )
        .slice(0, 4)
        .map((chat) => ({
          id: chat.id,
          title: chat.title,
          subtitle: `Conversation · ${chat.model}`,
          page: 'conversations' as PageKey,
        })),
    ]
  }, [query])

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/85 sm:px-6">
      <button
        type="button"
        onClick={onMenu}
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
        aria-label="Open sidebar"
      >
        <Menu size={20} />
      </button>

      <h2 className="hidden text-sm font-semibold text-slate-800 sm:block dark:text-slate-100">
        {pageTitles[page]}
      </h2>

      <div className="relative ml-auto w-full max-w-sm">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search users, chats, models…"
          className="input h-10 pl-9"
        />
        {query.trim() && (
          <div className="card absolute left-0 right-0 top-12 z-30 max-h-80 overflow-y-auto p-2 shadow-xl">
            {results.length === 0 ? (
              <p className="px-3 py-4 text-sm text-slate-400">No matches found.</p>
            ) : (
              results.map((result) => (
                <button
                  key={result.id}
                  type="button"
                  onClick={() => {
                    onNavigate(result.page)
                    setQuery('')
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                      {result.title}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {result.subtitle}
                    </p>
                  </div>
                  <ChevronRight size={15} className="text-slate-300" />
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleDark}
        className="rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label="Toggle dark mode"
      >
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button
        type="button"
        onClick={() => onToast('No new notifications')}
        className="rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label="Notifications"
      >
        <Bell size={18} />
      </button>
      <Avatar initials="AD" color="bg-indigo-500" size="sm" />
    </header>
  )
}
