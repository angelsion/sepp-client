import { ElectronAPI } from '@electron-toolkit/preload'

export interface RequestPayload {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: unknown
  header?: Record<string, string>
}

export interface RequestResult<T = unknown> {
  ok: boolean
  body?: T
  code?: number
  message?: string
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      request: (payload: RequestPayload) => Promise<RequestResult>
      login: (account: string, password: string) => Promise<RequestResult>
      logout: () => Promise<void>
      getAuthState: () => Promise<unknown>
    }
  }
}
