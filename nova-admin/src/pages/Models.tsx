import { useMemo, useState } from 'react'
import {
  Bot,
  CheckCircle2,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Zap,
} from 'lucide-react'
import type { ModelConfig, ProviderId } from '../data/store'
import { formatNumber, providerLabel } from '../data/store'
import { useAdminData } from '../data/AdminData'
import { Badge, Modal, PageHeader, Toggle } from '../components/ui'

const providerIds = Object.keys(providerLabel) as ProviderId[]

const providerAccent: Record<ProviderId, string> = {
  pollinations: 'bg-emerald-500',
  openrouter: 'bg-indigo-500',
  gemini: 'bg-amber-500',
  custom: 'bg-rose-500',
}

export default function ModelsPage({
  onToast,
}: {
  onToast: (message: string) => void
}) {
  const { data, mutate, refresh } = useAdminData()
  const models = data.models
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | ProviderId>('all')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({
    name: '',
    provider: 'openrouter' as ProviderId,
    context: '128K',
    free: true,
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return models.filter((model) => {
      const matchesQuery = !q || model.name.toLowerCase().includes(q)
      const matchesProvider = filter === 'all' || model.provider === filter
      return matchesQuery && matchesProvider
    })
  }, [models, query, filter])

  const toggleModel = async (model: ModelConfig) => {
    const next = !model.enabled
    try {
      await mutate(`/api/models/${model.id}`, 'PATCH', { enabled: next })
      onToast(`${model.name} ${next ? 'enabled' : 'disabled'}`)
    } catch {
      onToast('Could not update model — is the admin server running?')
    }
  }

  const addModel = async () => {
    const name = form.name.trim()
    if (!name) {
      onToast('Enter a model ID first')
      return
    }
    try {
      await mutate('/api/models', 'POST', {
        name,
        provider: form.provider,
        free: form.free,
        context: form.context.trim() || '128K',
      })
      setAdding(false)
      setForm({ name: '', provider: 'openrouter', context: '128K', free: true })
      onToast(`${name} added and enabled`)
    } catch {
      onToast('Could not add model — is the admin server running?')
    }
  }

  return (
    <div>
      <PageHeader
        title="Models & providers"
        subtitle="Control which models are available to users across every provider."
        action={
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-ghost border border-slate-200 dark:border-slate-700"
              onClick={async () => {
                await refresh()
                onToast('Model catalog refreshed from admin server')
              }}
            >
              <RefreshCw size={16} /> Refresh
            </button>
            <button type="button" className="btn-primary" onClick={() => setAdding(true)}>
              <Plus size={16} /> Add model
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {providerIds.map((id) => {
          const count = models.filter((model) => model.provider === id).length
          const enabled = models.filter(
            (model) => model.provider === id && model.enabled,
          ).length
          return (
            <div key={id} className="card p-4">
              <div className="flex items-center gap-3">
                <span className={`h-9 w-1.5 rounded-full ${providerAccent[id]}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                    {providerLabel[id]}
                  </p>
                  <p className="text-xs text-slate-400">{count} models</p>
                </div>
                <Bot size={18} className="text-slate-300 dark:text-slate-600" />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <KeyRound size={13} />
                  {id === 'pollinations' || id === 'custom'
                    ? 'Key optional'
                    : 'API key required'}
                </span>
                <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <CheckCircle2 size={13} /> {enabled} enabled
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <label className="relative block w-full sm:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="input pl-9"
              value={query}
              placeholder="Search models…"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select
            className="input w-auto !py-2.5"
            value={filter}
            onChange={(event) => setFilter(event.target.value as 'all' | ProviderId)}
          >
            <option value="all">All providers</option>
            {(Object.keys(providerLabel) as ProviderId[]).map((id) => (
              <option key={id} value={id}>
                {providerLabel[id]}
              </option>
            ))}
          </select>
          <span className="ml-auto text-xs text-slate-400">
            {models.filter((model) => model.enabled).length} of {models.length} enabled
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Model</th>
                <th className="px-4 py-3 font-medium">Provider</th>
                <th className="px-4 py-3 font-medium">Access</th>
                <th className="px-4 py-3 font-medium">Context</th>
                <th className="px-4 py-3 text-right font-medium">Requests</th>
                <th className="px-4 py-3 font-medium">Latency</th>
                <th className="px-4 py-3 text-right font-medium">Enabled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((model) => (
                <tr
                  key={model.id}
                  className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                        <Zap size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                          {model.name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">{model.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone="slate">{providerLabel[model.provider]}</Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    {model.free ? (
                      <Badge tone="green">Free</Badge>
                    ) : (
                      <Badge tone="amber">Paid</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {model.context}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {formatNumber(model.requests)}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {model.latency}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end">
                      <Toggle
                        checked={model.enabled}
                        onChange={() => toggleModel(model)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <Bot className="mx-auto mb-2 text-slate-300" />
                    <p className="text-sm text-slate-400">No models found.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={adding}
        title="Add a model"
        description="Register a model ID so users can select it in the app."
        onClose={() => setAdding(false)}
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Model ID
            </span>
            <input
              className="input font-mono"
              value={form.name}
              placeholder="vendor/model-name:free"
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Provider
              </span>
              <select
                className="input"
                value={form.provider}
                onChange={(event) =>
                  setForm({ ...form, provider: event.target.value as ProviderId })
                }
              >
                {(Object.keys(providerLabel) as ProviderId[]).map((id) => (
                  <option key={id} value={id}>
                    {providerLabel[id]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Context window
              </span>
              <input
                className="input"
                value={form.context}
                onChange={(event) => setForm({ ...form, context: event.target.value })}
              />
            </label>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Free model
              </p>
              <p className="text-xs text-slate-400">No usage cost per request</p>
            </div>
            <Toggle
              checked={form.free}
              onChange={(value) => setForm({ ...form, free: value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setAdding(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={addModel}>
              <Plus size={15} /> Add model
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
