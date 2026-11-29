import { useState } from 'react'
import {
  Bot,
  Database,
  MessageSquareText,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatNumber, formatTokens } from '../data/store'
import type { Activity as ActivityItem } from '../data/store'
import { useAdminData } from '../data/AdminData'
import { PageHeader, StatCard } from '../components/ui'

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid rgba(148,163,184,0.25)',
  background: 'rgba(255,255,255,0.96)',
  color: '#0f172a',
  fontSize: 12,
  boxShadow: '0 10px 30px rgba(15,23,42,0.08)',
}

const activityIcons: Record<ActivityItem['type'], typeof MessageSquareText> = {
  message: MessageSquareText,
  user: Users,
  model: Bot,
  alert: Zap,
}

const activityColors: Record<ActivityItem['type'], string> = {
  message: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
  user: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
  model: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300',
  alert: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <Database size={26} className="text-slate-300 dark:text-slate-600" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-300">
        No data yet
      </p>
      <p className="max-w-xs text-xs text-slate-400">{label}</p>
    </div>
  )
}

export default function Dashboard() {
  const [metric, setMetric] = useState<'messages' | 'tokens'>('messages')
  const { data, connected, loading } = useAdminData()
  const { activity, models, providerShare, usage, users } = data

  const messagesToday = usage.at(-1)?.messages ?? 0
  const totalTokens = usage.reduce((sum, point) => sum + point.tokens, 0)
  const measurableModels = models.filter((model) => model.latency !== '—')
  const avgLatency = measurableModels.length
    ? `${(
        measurableModels.reduce(
          (sum, model) => sum + parseFloat(model.latency) || 0,
          0,
        ) / measurableModels.length
      ).toFixed(1)}s`
    : '—'
  const maxRequests = Math.max(...models.map((model) => model.requests), 1)
  const isEmpty =
    users.length === 0 &&
    usage.length === 0 &&
    activity.length === 0 &&
    models.length === 0

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of activity across Nova Chat."
        action={
          <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            {connected ? (isEmpty ? 'Live · empty' : 'Live') : loading ? 'Connecting…' : 'No data connected'}
          </span>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total users"
          value={`${users.length}`}
          hint={users.length ? 'Registered accounts' : 'Connect a backend to see users'}
        />
        <StatCard
          icon={MessageSquareText}
          label="Messages today"
          value={formatNumber(messagesToday)}
          hint={messagesToday ? 'Latest usage entry' : 'No usage data available'}
          iconClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300"
        />
        <StatCard
          icon={Zap}
          label="Tokens used"
          value={formatTokens(totalTokens)}
          hint={totalTokens ? 'Across recorded usage' : 'No token data available'}
          iconClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300"
        />
        <StatCard
          icon={TrendingUp}
          label="Avg. response"
          value={avgLatency}
          hint={measurableModels.length ? 'Enabled models' : 'No model metrics'}
          iconClass="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Usage overview
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {usage.length ? 'Recorded usage over time' : 'No usage records'}
              </p>
            </div>
            {usage.length > 0 && (
              <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {(['messages', 'tokens'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setMetric(item)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                      metric === item
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
          {usage.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={usage}
                  margin={{ top: 4, right: 8, left: -22, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="usageFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(148,163,184,0.18)"
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    interval={2}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickFormatter={(value: number) => formatNumber(value)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number) => [
                      metric === 'tokens' ? `${value}K tokens` : formatNumber(value),
                      metric === 'tokens' ? 'Tokens' : 'Messages',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey={metric}
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fill="url(#usageFill)"
                    activeDot={{ r: 5, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState label="Usage charts appear here once an API supplies usage data." />
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Provider share
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">By request volume</p>
          {providerShare.length ? (
            <>
              <div className="relative mx-auto h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={providerShare}
                      dataKey="value"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {providerShare.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [`${value}%`, 'Share']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-semibold text-slate-900 dark:text-white">
                    100%
                  </span>
                  <span className="text-[11px] text-slate-400">of requests</span>
                </div>
              </div>
              <div className="mt-2 space-y-2">
                {providerShare.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-2 text-sm">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: entry.color }}
                    />
                    <span className="flex-1 text-slate-600 dark:text-slate-300">
                      {entry.name}
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {entry.value}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState label="Provider breakdown appears here once requests are recorded." />
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">
            Recent activity
          </h3>
          {activity.length ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activity.map((item) => {
                const Icon = activityIcons[item.type]
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${activityColors[item.type]}`}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate-700 dark:text-slate-200">
                        <span className="font-medium">{item.user}</span> {item.action}
                      </p>
                      <p className="truncate text-xs text-slate-400">{item.detail}</p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">{item.time}</span>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState label="Signups, model changes and alerts will show up here." />
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 dark:text-white">Top models</h3>
          <p className="mt-0.5 text-xs text-slate-400">Requests this week</p>
          {models.length ? (
            <div className="mt-5 space-y-4">
              {models.slice(0, 5).map((model) => {
                const percent = Math.round((model.requests / maxRequests) * 100)
                return (
                  <div key={model.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                        {model.name}
                      </span>
                      <span className="shrink-0 text-xs text-slate-400">
                        {formatNumber(model.requests)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState label="Add models in Models & providers to see rankings." />
          )}
        </div>
      </div>
    </div>
  )
}
