import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Bell, Gauge, Save, Settings2, SlidersHorizontal } from 'lucide-react'
import type { ProviderId } from '../data/store'
import { providerLabel } from '../data/store'
import { useAdminData } from '../data/AdminData'
import { PageHeader, Toggle } from '../components/ui'

type Tab = 'general' | 'ai' | 'limits' | 'notifications'

const tabs: { key: Tab; label: string; icon: typeof Settings2 }[] = [
  { key: 'general', label: 'General', icon: Settings2 },
  { key: 'ai', label: 'AI defaults', icon: SlidersHorizontal },
  { key: 'limits', label: 'Limits', icon: Gauge },
  { key: 'notifications', label: 'Notifications', icon: Bell },
]

export default function SettingsPage({
  onToast,
}: {
  onToast: (message: string) => void
}) {
  const { data, mutate } = useAdminData()
  const [hydrated, setHydrated] = useState(false)
  const [tab, setTab] = useState<Tab>('general')
  const [general, setGeneral] = useState({
    name: 'Nova Chat',
    email: 'admin@nova.ai',
    timezone: 'UTC',
    registration: true,
  })
  const [ai, setAi] = useState({
    provider: 'pollinations' as ProviderId,
    model: 'openai-fast',
    prompt: 'You are a helpful, concise assistant.',
    streaming: true,
    temperature: 0.7,
    maxTokens: 2048,
    freeOnly: true,
  })
  const [limits, setLimits] = useState({
    messagesPerDay: 200,
    tokensPerRequest: 4096,
    maxChats: 100,
    rateLimit: true,
  })
  const [notifications, setNotifications] = useState({
    newUsers: true,
    errors: true,
    usageDigest: false,
    weeklyReport: true,
  })

  useEffect(() => {
    if (hydrated || Object.keys(data.settings).length === 0) return
    const loaded = data.settings as {
      general?: typeof general
      ai?: typeof ai
      limits?: typeof limits
      notifications?: typeof notifications
    }
    if (loaded.general) setGeneral({ ...general, ...loaded.general })
    if (loaded.ai) setAi({ ...ai, ...loaded.ai })
    if (loaded.limits) setLimits({ ...limits, ...loaded.limits })
    if (loaded.notifications) {
      setNotifications({ ...notifications, ...loaded.notifications })
    }
    setHydrated(true)
  }, [data.settings, hydrated])

  const save = async () => {
    try {
      await mutate('/api/settings', 'PUT', {
        general,
        ai,
        limits,
        notifications,
      })
      onToast('Settings saved successfully')
    } catch {
      onToast('Could not save settings — is the admin server running?')
    }
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Configure the workspace and default AI behaviour."
        action={
          <button type="button" className="btn-primary" onClick={save}>
            <Save size={16} /> Save changes
          </button>
        }
      />

      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 dark:border-slate-800">
        {tabs.map((item) => {
          const active = tab === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-300'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <item.icon size={16} />
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="card mt-5 max-w-3xl p-6">
        {tab === 'general' && (
          <div className="space-y-5">
            <Section title="Workspace" description="Basic details shown across the console.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Workspace name">
                  <input
                    className="input"
                    value={general.name}
                    onChange={(event) => setGeneral({ ...general, name: event.target.value })}
                  />
                </Field>
                <Field label="Admin email">
                  <input
                    className="input"
                    type="email"
                    value={general.email}
                    onChange={(event) => setGeneral({ ...general, email: event.target.value })}
                  />
                </Field>
                <Field label="Timezone">
                  <select
                    className="input"
                    value={general.timezone}
                    onChange={(event) => setGeneral({ ...general, timezone: event.target.value })}
                  >
                    <option>UTC</option>
                    <option>America/New_York</option>
                    <option>Europe/London</option>
                    <option>Asia/Kolkata</option>
                    <option>Asia/Tokyo</option>
                  </select>
                </Field>
              </div>
            </Section>
            <SettingRow
              title="Open registration"
              description="Allow new users to create an account."
              checked={general.registration}
              onChange={(value) => setGeneral({ ...general, registration: value })}
            />
          </div>
        )}

        {tab === 'ai' && (
          <div className="space-y-5">
            <Section
              title="Defaults for new chats"
              description="Users can override these in the mobile app settings."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Default provider">
                  <select
                    className="input"
                    value={ai.provider}
                    onChange={(event) =>
                      setAi({ ...ai, provider: event.target.value as ProviderId })
                    }
                  >
                    {(Object.keys(providerLabel) as ProviderId[]).map((id) => (
                      <option key={id} value={id}>
                        {providerLabel[id]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Default model">
                  <input
                    className="input font-mono"
                    value={ai.model}
                    onChange={(event) => setAi({ ...ai, model: event.target.value })}
                  />
                </Field>
              </div>
              <div className="mt-4">
                <Field label="System prompt">
                  <textarea
                    className="input min-h-24 resize-y"
                    value={ai.prompt}
                    onChange={(event) => setAi({ ...ai, prompt: event.target.value })}
                  />
                </Field>
              </div>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                    Temperature <span className="text-slate-400">{ai.temperature.toFixed(1)}</span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={ai.temperature}
                    className="w-full accent-indigo-600"
                    onChange={(event) =>
                      setAi({ ...ai, temperature: Number(event.target.value) })
                    }
                  />
                </label>
                <label className="block">
                  <span className="mb-2 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                    Max tokens <span className="text-slate-400">{ai.maxTokens}</span>
                  </span>
                  <input
                    type="range"
                    min="256"
                    max="8192"
                    step="256"
                    value={ai.maxTokens}
                    className="w-full accent-indigo-600"
                    onChange={(event) =>
                      setAi({ ...ai, maxTokens: Number(event.target.value) })
                    }
                  />
                </label>
              </div>
            </Section>
            <SettingRow
              title="Stream responses"
              description="Display answers token by token as they are generated."
              checked={ai.streaming}
              onChange={(value) => setAi({ ...ai, streaming: value })}
            />
            <SettingRow
              title="Free models only"
              description="Hide paid models from the model picker on OpenRouter."
              checked={ai.freeOnly}
              onChange={(value) => setAi({ ...ai, freeOnly: value })}
            />
          </div>
        )}

        {tab === 'limits' && (
          <div className="space-y-5">
            <Section title="Usage limits" description="Applied to all non-admin accounts.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Messages per day">
                  <input
                    className="input"
                    type="number"
                    min="1"
                    value={limits.messagesPerDay}
                    onChange={(event) =>
                      setLimits({ ...limits, messagesPerDay: Number(event.target.value) })
                    }
                  />
                </Field>
                <Field label="Tokens per request">
                  <input
                    className="input"
                    type="number"
                    min="256"
                    step="256"
                    value={limits.tokensPerRequest}
                    onChange={(event) =>
                      setLimits({ ...limits, tokensPerRequest: Number(event.target.value) })
                    }
                  />
                </Field>
                <Field label="Max chats per user">
                  <input
                    className="input"
                    type="number"
                    min="1"
                    value={limits.maxChats}
                    onChange={(event) =>
                      setLimits({ ...limits, maxChats: Number(event.target.value) })
                    }
                  />
                </Field>
              </div>
            </Section>
            <SettingRow
              title="Rate limiting"
              description="Throttle requests per user to protect provider quotas."
              checked={limits.rateLimit}
              onChange={(value) => setLimits({ ...limits, rateLimit: value })}
            />
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-1">
            <Section
              title="Events"
              description="Choose which activity sends an email to admins."
            >
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <SettingRow
                  title="New user signups"
                  description="When someone joins the workspace."
                  checked={notifications.newUsers}
                  onChange={(value) => setNotifications({ ...notifications, newUsers: value })}
                />
                <SettingRow
                  title="Provider errors"
                  description="When a request fails or a key is invalid."
                  checked={notifications.errors}
                  onChange={(value) => setNotifications({ ...notifications, errors: value })}
                />
                <SettingRow
                  title="Usage digest"
                  description="Daily summary of messages and tokens."
                  checked={notifications.usageDigest}
                  onChange={(value) =>
                    setNotifications({ ...notifications, usageDigest: value })
                  }
                />
                <SettingRow
                  title="Weekly report"
                  description="Monday overview of growth and model usage."
                  checked={notifications.weeklyReport}
                  onChange={(value) =>
                    setNotifications({ ...notifications, weeklyReport: value })
                  }
                />
              </div>
            </Section>
          </div>
        )}

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-5 dark:border-slate-800">
          <button type="button" className="btn-primary" onClick={save}>
            <Save size={16} /> Save changes
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </span>
      {children}
    </label>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div>
      <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mb-4 mt-0.5 text-xs text-slate-400">{description}</p>
      {children}
    </div>
  )
}

function SettingRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div>
        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{title}</p>
        <p className="mt-0.5 text-xs text-slate-400">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  )
}
