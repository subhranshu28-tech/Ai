export type ProviderId = 'pollinations' | 'openrouter' | 'gemini' | 'custom'
export type UserStatus = 'active' | 'suspended' | 'pending'

export interface User {
  id: string
  name: string
  email: string
  initials: string
  color: string
  plan: 'Free' | 'Pro' | 'Team'
  status: UserStatus
  chats: number
  messages: number
  joined: string
  lastActive: string
}

export interface ChatPreviewLine {
  role: 'user' | 'assistant'
  text: string
}

export interface Conversation {
  id: string
  title: string
  user: string
  email: string
  provider: ProviderId
  model: string
  messages: number
  tokens: number
  updated: string
  status: 'active' | 'archived'
  userId?: string
  preview?: ChatPreviewLine[]
}

export interface ModelConfig {
  id: string
  name: string
  provider: ProviderId
  free: boolean
  enabled: boolean
  context: string
  requests: number
  latency: string
}

export interface Activity {
  id: string
  user: string
  action: string
  detail: string
  time: string
  type: 'message' | 'user' | 'model' | 'alert'
}

export interface UsagePoint {
  day: string
  messages: number
  tokens: number
}

export interface ProviderShare {
  name: string
  value: number
  color: string
}

export interface AdminState {
  users: User[]
  conversations: Conversation[]
  models: ModelConfig[]
  activity: Activity[]
  usage: UsagePoint[]
  providerShare: ProviderShare[]
  settings: Record<string, unknown>
  updatedAt?: string | null
}

// No sample records are bundled. The bridge server supplies live collections.
export const users: User[] = []
export const conversations: Conversation[] = []
export const models: ModelConfig[] = []
export const activity: Activity[] = []
export const usage: UsagePoint[] = []
export const providerShare: ProviderShare[] = []

export const providerLabel: Record<ProviderId, string> = {
  pollinations: 'Pollinations',
  openrouter: 'OpenRouter',
  gemini: 'Gemini',
  custom: 'Custom',
}

export const formatNumber = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(1)}k` : `${value}`

export const formatTokens = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(1)}K` : `${value}`
