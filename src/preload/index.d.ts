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

// 登录凭证（账号 + 密码）
export interface AccountInfo {
  account: string
  password: string
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      request: (payload: RequestPayload) => Promise<RequestResult>
      setAuthState: (user: unknown) => Promise<void>
      setAccount: (info: AccountInfo) => Promise<void>
      getAccount: () => Promise<AccountInfo | undefined>
      logout: () => Promise<void>
      getAuthState: () => Promise<unknown>
    }
  }
}
