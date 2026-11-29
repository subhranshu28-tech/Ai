import cors from 'cors'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { fileURLToPath } from 'node:url'

const { Pool } = pg
const here = path.dirname(fileURLToPath(import.meta.url))
const port = Number(process.env.PORT || 3001)
const dataDir = path.join(here, 'data')
const dataFile = path.join(dataDir, 'state.json')
const databaseUrl = process.env.DATABASE_URL?.trim()
const pool = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      max: 2,
      ssl: databaseUrl.includes('localhost')
        ? undefined
        : { rejectUnauthorized: false },
    })
  : null

const defaultSettings = {
  general: {
    name: 'Nova Chat',
    email: 'admin@nova.ai',
    timezone: 'UTC',
    registration: true,
  },
  ai: {
    provider: 'pollinations',
    model: 'openai-fast',
    prompt: 'You are a helpful, concise assistant.',
    streaming: true,
    temperature: 0.7,
    maxTokens: 2048,
    freeOnly: true,
  },
  limits: {
    messagesPerDay: 200,
    tokensPerRequest: 4096,
    maxChats: 100,
    rateLimit: true,
  },
  notifications: {
    newUsers: true,
    errors: true,
    usageDigest: false,
    weeklyReport: true,
  },
}

const providerLabels = {
  pollinations: 'Pollinations',
  openrouter: 'OpenRouter',
  gemini: 'Gemini',
  custom: 'Custom',
}

const providerColors = {
  pollinations: '#10b981',
  openrouter: '#6366f1',
  gemini: '#f59e0b',
  custom: '#f43f5e',
}

let state = emptyState()

function emptyState() {
  return {
    users: [],
    conversations: [],
    models: [],
    activity: [],
    usage: [],
    settings: structuredClone(defaultSettings),
    updatedAt: null,
  }
}

function normalizeState(candidate) {
  const base = emptyState()
  if (!candidate || typeof candidate !== 'object') return base
  return {
    ...base,
    ...candidate,
    settings: {
      general: { ...base.settings.general, ...candidate.settings?.general },
      ai: { ...base.settings.ai, ...candidate.settings?.ai },
      limits: { ...base.settings.limits, ...candidate.settings?.limits },
      notifications: {
        ...base.settings.notifications,
        ...candidate.settings?.notifications,
      },
    },
  }
}

async function loadState() {
  if (!pool) {
    try {
      return normalizeState(JSON.parse(fs.readFileSync(dataFile, 'utf8')))
    } catch {
      return emptyState()
    }
  }

  await pool.query('CREATE SCHEMA IF NOT EXISTS nova_admin')
  await pool.query(`
    CREATE TABLE IF NOT EXISTS nova_admin.state (
      id integer PRIMARY KEY CHECK (id = 1),
      data jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `)
  await pool.query(
    `INSERT INTO nova_admin.state (id, data)
     SELECT 1, $1::jsonb
     WHERE NOT EXISTS (SELECT 1 FROM nova_admin.state WHERE id = 1)`,
    [JSON.stringify(emptyState())],
  )
  const result = await pool.query('SELECT data FROM nova_admin.state WHERE id = 1')
  return normalizeState(result.rows[0]?.data)
}

async function saveState() {
  state.updatedAt = new Date().toISOString()
  if (pool) {
    await pool.query('UPDATE nova_admin.state SET data = $1::jsonb, updated_at = now() WHERE id = 1', [
      JSON.stringify(state),
    ])
    return
  }
  fs.mkdirSync(dataDir, { recursive: true })
  const temporary = `${dataFile}.tmp`
  fs.writeFileSync(temporary, JSON.stringify(state, null, 2))
  fs.renameSync(temporary, dataFile)
}

function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

function upsert(list, item) {
  const index = list.findIndex((entry) => entry.id === item.id)
  if (index === -1) {
    list.unshift(item)
    return item
  }
  list[index] = { ...list[index], ...item }
  return list[index]
}

function recomputeUserStats() {
  for (const user of state.users) {
    const chats = state.conversations.filter((chat) => chat.userId === user.id)
    user.chats = chats.length
    user.messages = chats.reduce((sum, chat) => sum + (chat.messages || 0), 0)
  }
}

function providerShare() {
  const counts = {}
  for (const chat of state.conversations) {
    counts[chat.provider] = (counts[chat.provider] || 0) + 1
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0)
  if (!total) return []
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([provider, value]) => ({
      name: providerLabels[provider] || provider,
      value: Math.round((value / total) * 100),
      color: providerColors[provider] || '#94a3b8',
    }))
}

function publicState() {
  recomputeUserStats()
  return { ...state, providerShare: providerShare() }
}

function initials(name) {
  return String(name || 'NU')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function timeLabel(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Just now'
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

async function start() {
  try {
    state = await loadState()
  } catch (error) {
    console.error('Could not load Nova Admin state:', error)
    process.exit(1)
  }

  const app = express()
  app.use(cors())
  app.use(express.json({ limit: '2mb' }))

  const route = (handler) => async (request, response, next) => {
    try {
      await handler(request, response)
    } catch (error) {
      console.error(`Request ${request.method} ${request.path} failed:`, error)
      if (!response.headersSent) {
        response.status(500).json({ error: 'internal_server_error' })
      }
      next(error)
    }
  }

  app.get('/api/health', (_request, response) => {
    response.json({
      ok: true,
      service: 'nova-server',
      storage: pool ? 'postgres' : 'file',
      updatedAt: state.updatedAt,
    })
  })

  app.get('/api/state', (_request, response) => {
    response.json(publicState())
  })

  app.post(
    '/api/ingest',
    route(async (request, response) => {
      const body = request.body || {}
      const deviceId = String(body.deviceId || '').trim()
      if (!deviceId) {
        return response.status(400).json({ error: 'deviceId is required' })
      }

      const incomingUser = body.user || {}
      upsert(state.users, {
        id: deviceId,
        name: incomingUser.name || 'Nova User',
        email: incomingUser.email || `${deviceId}@device.local`,
        initials: incomingUser.initials || initials(incomingUser.name || 'Nova User'),
        color: incomingUser.color || 'bg-indigo-500',
        plan: incomingUser.plan || 'Free',
        status: 'active',
        chats: 0,
        messages: 0,
        joined: incomingUser.joined || dayKey(),
        lastActive: 'Just now',
      })

      const incomingConversations = Array.isArray(body.conversations)
        ? body.conversations
        : body.conversation
          ? [body.conversation]
          : []
      for (const conversation of incomingConversations) {
        if (!conversation?.id) continue
        upsert(state.conversations, {
          ...conversation,
          userId: deviceId,
          status: conversation.status || 'active',
        })
      }

      if (Array.isArray(body.activity)) {
        for (const event of body.activity) {
          if (!event?.id) continue
          upsert(state.activity, {
            ...event,
            time: timeLabel(event.time || new Date().toISOString()),
          })
        }
        state.activity.sort((a, b) => String(b.time).localeCompare(String(a.time)))
        state.activity = state.activity.slice(0, 200)
      }

      if (Array.isArray(body.models)) {
        for (const model of body.models) {
          if (!model?.id) continue
          const existing = state.models.find((entry) => entry.id === model.id)
          if (existing) {
            existing.requests =
              model.requests == null
                ? existing.requests || 0
                : Number(model.requests)
            if (model.latency && model.latency !== '—') {
              existing.latency = model.latency
            }
          } else {
            state.models.unshift({
              id: model.id,
              name: model.name || model.id,
              provider: model.provider || 'custom',
              free: model.free ?? true,
              enabled: model.enabled ?? true,
              context: model.context || '—',
              requests: model.requests || 1,
              latency: model.latency || '—',
            })
          }
        }
      }

      if (body.usage) {
        const day = body.usage.day || dayKey()
        const existing = state.usage.find((point) => point.day === day)
        if (existing && body.usage.replace) {
          existing.messages = Number(body.usage.messages) || 0
          existing.tokens = Number(body.usage.tokens) || 0
        } else if (existing) {
          existing.messages += Number(body.usage.messages) || 0
          existing.tokens += Number(body.usage.tokens) || 0
        } else {
          state.usage.push({
            day,
            messages: Number(body.usage.messages) || 0,
            tokens: Number(body.usage.tokens) || 0,
          })
        }
        state.usage.sort((a, b) => a.day.localeCompare(b.day))
        state.usage = state.usage.slice(-30)
      }

      await saveState()
      response.json({ ok: true, state: publicState() })
    }),
  )

  app.post(
    '/api/users',
    route(async (request, response) => {
      const { name, email, plan = 'Free' } = request.body || {}
      if (!name || !email) {
        return response.status(400).json({ error: 'name and email are required' })
      }
      const user = {
        id: `u${Date.now()}`,
        name: String(name),
        email: String(email),
        initials: initials(name),
        color: 'bg-indigo-500',
        plan,
        status: 'pending',
        chats: 0,
        messages: 0,
        joined: dayKey(),
        lastActive: 'Just now',
      }
      state.users.unshift(user)
      await saveState()
      response.status(201).json(user)
    }),
  )

  app.patch(
    '/api/users/:id',
    route(async (request, response) => {
      const user = state.users.find((entry) => entry.id === request.params.id)
      if (!user) return response.status(404).json({ error: 'user not found' })
      if (request.body?.status) user.status = request.body.status
      await saveState()
      response.json(user)
    }),
  )

  app.delete(
    '/api/users/:id',
    route(async (request, response) => {
      state.users = state.users.filter((entry) => entry.id !== request.params.id)
      state.conversations = state.conversations.filter(
        (chat) => chat.userId !== request.params.id,
      )
      await saveState()
      response.json({ ok: true })
    }),
  )

  app.patch(
    '/api/conversations/:id',
    route(async (request, response) => {
      const chat = state.conversations.find(
        (entry) => entry.id === request.params.id,
      )
      if (!chat) {
        return response.status(404).json({ error: 'conversation not found' })
      }
      if (request.body?.status) chat.status = request.body.status
      await saveState()
      response.json(chat)
    }),
  )

  app.delete(
    '/api/conversations/:id',
    route(async (request, response) => {
      state.conversations = state.conversations.filter(
        (entry) => entry.id !== request.params.id,
      )
      await saveState()
      response.json({ ok: true })
    }),
  )

  app.post(
    '/api/models',
    route(async (request, response) => {
      const { name, provider = 'openrouter', context = '128K', free = true } =
        request.body || {}
      if (!name) return response.status(400).json({ error: 'name is required' })
      const model = {
        id: `m${Date.now()}`,
        name: String(name),
        provider,
        free: Boolean(free),
        enabled: true,
        context: String(context),
        requests: 0,
        latency: '—',
      }
      state.models.unshift(model)
      await saveState()
      response.status(201).json(model)
    }),
  )

  app.patch(
    '/api/models/:id',
    route(async (request, response) => {
      const model = state.models.find((entry) => entry.id === request.params.id)
      if (!model) return response.status(404).json({ error: 'model not found' })
      if (typeof request.body?.enabled === 'boolean') {
        model.enabled = request.body.enabled
      }
      await saveState()
      response.json(model)
    }),
  )

  app.put(
    '/api/settings',
    route(async (request, response) => {
      const incoming = request.body || {}
      for (const section of Object.keys(defaultSettings)) {
        if (incoming[section]) {
          state.settings[section] = {
            ...state.settings[section],
            ...incoming[section],
          }
        }
      }
      await saveState()
      response.json(state.settings)
    }),
  )

  app.delete(
    '/api/state',
    route(async (_request, response) => {
      state = emptyState()
      await saveState()
      response.json({ ok: true })
    }),
  )

  app.listen(port, () => {
    console.log(
      `nova-server listening on http://localhost:${port} (${pool ? 'postgres' : 'file'} storage)`,
    )
  })
}

await start()
