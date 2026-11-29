import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
  Plus,
  ShieldBan,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react'
import type { User, UserStatus } from '../data/store'
import { users as initialUsers } from '../data/store'
import {
  Avatar,
  Badge,
  Modal,
  PageHeader,
  SearchInput,
} from '../components/ui'

const PAGE_SIZE = 6

const statusTone: Record<UserStatus, 'green' | 'amber' | 'rose'> = {
  active: 'green',
  pending: 'amber',
  suspended: 'rose',
}

const planTone: Record<User['plan'], 'indigo' | 'sky' | 'slate'> = {
  Team: 'indigo',
  Pro: 'sky',
  Free: 'slate',
}

export default function UsersPage({
  onToast,
}: {
  onToast: (message: string) => void
}) {
  const [users, setUsers] = useState<User[]>(initialUsers)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | UserStatus>('all')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<User | null>(null)
  const [deleting, setDeleting] = useState<User | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', plan: 'Free' as User['plan'] })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return users.filter((user) => {
      const matchesQuery =
        !q ||
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q)
      const matchesStatus = status === 'all' || user.status === status
      return matchesQuery && matchesStatus
    })
  }, [users, query, status])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const visible = filtered.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  )

  const toggleStatus = (user: User) => {
    const next: UserStatus = user.status === 'suspended' ? 'active' : 'suspended'
    setUsers((previous) =>
      previous.map((item) =>
        item.id === user.id ? { ...item, status: next } : item,
      ),
    )
    onToast(
      next === 'suspended'
        ? `${user.name} has been suspended`
        : `${user.name} has been reactivated`,
    )
  }

  const removeUser = () => {
    if (!deleting) return
    setUsers((previous) => previous.filter((user) => user.id !== deleting.id))
    onToast(`${deleting.name} was removed`)
    setDeleting(null)
  }

  const addUser = () => {
    const name = form.name.trim()
    const email = form.email.trim()
    if (!name || !email) {
      onToast('Name and email are required')
      return
    }
    const initials = name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
    setUsers((previous) => [
      {
        id: `u${Date.now()}`,
        name,
        email,
        initials,
        color: 'bg-indigo-500',
        plan: form.plan,
        status: 'pending',
        chats: 0,
        messages: 0,
        joined: new Date().toISOString().slice(0, 10),
        lastActive: 'Just now',
      },
      ...previous,
    ])
    setAdding(false)
    setForm({ name: '', email: '', plan: 'Free' })
    onToast(`${name} was added as a pending user`)
  }

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Manage accounts, plans and access for everyone on Nova Chat."
        action={
          <button type="button" className="btn-primary" onClick={() => setAdding(true)}>
            <UserPlus size={16} />
            Add user
          </button>
        }
      />

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <SearchInput value={query} onChange={setQuery} placeholder="Search users…" />
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'active', 'pending', 'suspended'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setStatus(item)
                  setPage(0)
                }}
                className={`rounded-lg px-3 py-2 text-xs font-medium capitalize transition ${
                  status === item
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <span className="ml-auto text-xs text-slate-400">
            {filtered.length} of {users.length} users
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Chats</th>
                <th className="px-4 py-3 text-right font-medium">Messages</th>
                <th className="px-4 py-3 font-medium">Last active</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visible.map((user) => (
                <tr
                  key={user.id}
                  className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar initials={user.initials} color={user.color} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={planTone[user.plan]}>{user.plan}</Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={statusTone[user.status]}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {user.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {user.chats}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {user.messages.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                    {user.lastActive}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => setSelected(user)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label={`View ${user.name}`}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStatus(user)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label={`Toggle status for ${user.name}`}
                      >
                        {user.status === 'suspended' ? (
                          <ShieldCheck size={16} />
                        ) : (
                          <ShieldBan size={16} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(user)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        aria-label={`Delete ${user.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <MoreHorizontal className="mx-auto mb-2 text-slate-300" />
                    <p className="text-sm text-slate-400">No users match your filters.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>
            Page {currentPage + 1} of {pageCount}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-ghost !px-2.5 !py-1.5"
              disabled={currentPage === 0}
              onClick={() => setPage((value) => Math.max(0, value - 1))}
            >
              <ChevronLeft size={15} /> Previous
            </button>
            <button
              type="button"
              className="btn-ghost !px-2.5 !py-1.5"
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage((value) => value + 1)}
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        title={selected?.name ?? ''}
        description={selected?.email}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div>
            <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <Avatar initials={selected.initials} color={selected.color} />
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">
                  {selected.plan} plan
                </p>
                <p className="text-xs text-slate-400">
                  Joined {selected.joined} · {selected.status}
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                ['Chats', selected.chats],
                ['Messages', selected.messages],
                ['Last active', selected.lastActive],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <p className="text-lg font-semibold text-slate-800 dark:text-white">
                    {String(value)}
                  </p>
                  <p className="text-[11px] text-slate-400">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title="Delete user?"
        description="This removes the account from the current list. This action cannot be undone."
        onClose={() => setDeleting(null)}
      >
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setDeleting(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn bg-rose-600 text-white hover:bg-rose-500"
            onClick={removeUser}
          >
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </Modal>

      <Modal
        open={adding}
        title="Add a user"
        description="Create a new account in this workspace."
        onClose={() => setAdding(false)}
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Full name
            </span>
            <input
              className="input"
              value={form.name}
              placeholder="Jane Doe"
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Email
            </span>
            <input
              className="input"
              type="email"
              value={form.email}
              placeholder="jane@example.com"
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Plan
            </span>
            <select
              className="input"
              value={form.plan}
              onChange={(event) =>
                setForm({ ...form, plan: event.target.value as User['plan'] })
              }
            >
              <option>Free</option>
              <option>Pro</option>
              <option>Team</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setAdding(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={addUser}>
              <Plus size={15} /> Add user
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
