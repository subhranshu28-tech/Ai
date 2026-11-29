import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { fetchState, mutateState } from './api'
import type { AdminState } from './store'

const emptyState: AdminState = {
  users: [],
  conversations: [],
  models: [],
  activity: [],
  usage: [],
  providerShare: [],
  settings: {},
  updatedAt: null,
}

interface AdminDataValue {
  data: AdminState
  connected: boolean
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  mutate: (path: string, method: string, body?: unknown) => Promise<void>
}

const AdminDataContext = createContext<AdminDataValue | null>(null)

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AdminState>(emptyState)
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const next = await fetchState()
      setData(next)
      setConnected(true)
      setError(null)
    } catch (cause) {
      setConnected(false)
      setError(cause instanceof Error ? cause.message : 'Admin server unreachable')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 5000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const mutate = useCallback(
    async (path: string, method: string, body?: unknown) => {
      await mutateState(path, method, body)
      await refresh()
    },
    [refresh],
  )

  const value = useMemo(
    () => ({ data, connected, loading, error, refresh, mutate }),
    [data, connected, loading, error, refresh, mutate],
  )

  return (
    <AdminDataContext.Provider value={value}>
      {children}
    </AdminDataContext.Provider>
  )
}

export function useAdminData() {
  const value = useContext(AdminDataContext)
  if (!value) throw new Error('useAdminData must be used inside AdminDataProvider')
  return value
}
