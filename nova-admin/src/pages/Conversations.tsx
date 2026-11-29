import { useMemo, useState } from 'react'
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  MessageSquareText,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import type { Conversation, ProviderId } from '../data/store'
import { conversations as initialConversations, formatNumber, providerLabel } from '../data/store'
import { Badge, Modal, PageHeader, SearchInput } from '../components/ui'

const PAGE_SIZE = 6

const providerTone: Record<ProviderId, 'indigo' | 'green' | 'amber' | 'rose'> = {
  openrouter: 'indigo',
  pollinations: 'green',
  gemini: 'amber',
  custom: 'rose',
}

function transcript(chat: Conversation) {
  return [
    { role: 'user', text: `Help me with: ${chat.title.toLowerCase()}.` },
    {
      role: 'assistant',
      text: `Sure — here's a starting point for **${chat.title}**. I broke it into clear steps so you can iterate quickly. Let me know which part you'd like to expand.`,
    },
    {
      role: 'user',
      text: 'Can you make it more concise and add a short example?',
    },
    {
      role: 'assistant',
      text: `Absolutely. Here's the condensed version with an example, generated using \`${chat.model}\`.`,
    },
  ]
}

export default function ConversationsPage({
  onToast,
}: {
  onToast: (message: string) => void
}) {
  const [chats, setChats] = useState<Conversation[]>(initialConversations)
  const [query, setQuery] = useState('')
  const [provider, setProvider] = useState<'all' | ProviderId>('all')
  const [showArchived, setShowArchived] = useState(true)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Conversation | null>(null)
  const [deleting, setDeleting] = useState<Conversation | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return chats.filter((chat) => {
      const matchesQuery =
        !q ||
        chat.title.toLowerCase().includes(q) ||
        chat.user.toLowerCase().includes(q) ||
        chat.model.toLowerCase().includes(q)
      const matchesProvider = provider === 'all' || chat.provider === provider
      const matchesStatus = showArchived || chat.status === 'active'
      return matchesQuery && matchesProvider && matchesStatus
    })
  }, [chats, query, provider, showArchived])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const visible = filtered.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  )

  const toggleArchive = (chat: Conversation) => {
    const next = chat.status === 'active' ? 'archived' : 'active'
    setChats((previous) =>
      previous.map((item) =>
        item.id === chat.id ? { ...item, status: next } : item,
      ),
    )
    onToast(next === 'archived' ? 'Conversation archived' : 'Conversation restored')
  }

  const removeChat = () => {
    if (!deleting) return
    setChats((previous) => previous.filter((chat) => chat.id !== deleting.id))
    onToast(`Deleted “${deleting.title}”`)
    setDeleting(null)
  }

  return (
    <div>
      <PageHeader
        title="Conversations"
        subtitle="Browse and moderate every chat across all providers."
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => onToast('Export started — CSV generated')}
          >
            <Download size={16} />
            Export all
          </button>
        }
      />

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <SearchInput
            value={query}
            onChange={(value) => {
              setQuery(value)
              setPage(0)
            }}
            placeholder="Search chats, users or models…"
          />
          <select
            className="input w-auto !py-2.5"
            value={provider}
            onChange={(event) => {
              setProvider(event.target.value as 'all' | ProviderId)
              setPage(0)
            }}
          >
            <option value="all">All providers</option>
            {(Object.keys(providerLabel) as ProviderId[]).map((id) => (
              <option key={id} value={id}>
                {providerLabel[id]}
              </option>
            ))}
          </select>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.target.checked)}
            />
            Include archived
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Conversation</th>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Provider / model</th>
                <th className="px-4 py-3 text-right font-medium">Messages</th>
                <th className="px-4 py-3 text-right font-medium">Tokens</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visible.map((chat) => (
                <tr
                  key={chat.id}
                  className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                        <MessageSquareText size={17} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                          {chat.title}
                        </p>
                        <p className="text-xs text-slate-400">
                          {chat.status === 'archived' ? 'Archived' : 'Active'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="truncate text-slate-700 dark:text-slate-200">
                      {chat.user}
                    </p>
                    <p className="truncate text-xs text-slate-400">{chat.email}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={providerTone[chat.provider]}>
                      {providerLabel[chat.provider]}
                    </Badge>
                    <p className="mt-1 max-w-[190px] truncate text-xs text-slate-400">
                      {chat.model}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {chat.messages}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {formatNumber(chat.tokens)}
                  </td>
                  <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                    {chat.updated}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => setSelected(chat)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label={`View ${chat.title}`}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchive(chat)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10"
                        aria-label="Toggle archive"
                      >
                        {chat.status === 'active' ? (
                          <Archive size={16} />
                        ) : (
                          <RotateCcw size={16} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(chat)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        aria-label="Delete"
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
                    <MessageSquareText className="mx-auto mb-2 text-slate-300" />
                    <p className="text-sm text-slate-400">
                      No conversations match your filters.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>
            Showing {visible.length} of {filtered.length} conversations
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
        title={selected?.title ?? ''}
        description={
          selected
            ? `${selected.user} · ${providerLabel[selected.provider]} · ${selected.messages} messages`
            : undefined
        }
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div>
            <div
              className="max-h-80 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50"
              style={{ scrollbarGutter: 'stable' }}
            >
              {transcript(selected).map((line, index) => (
                <div
                  key={index}
                  className={`flex ${line.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      line.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {line.text}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onToast(`Exported “${selected.title}” as Markdown`)}
              >
                <Download size={15} /> Export
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setSelected(null)}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title="Delete conversation?"
        description="The chat and its messages will be removed from this workspace."
        onClose={() => setDeleting(null)}
      >
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setDeleting(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn bg-rose-600 text-white hover:bg-rose-500"
            onClick={removeChat}
          >
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </Modal>
    </div>
  )
}
