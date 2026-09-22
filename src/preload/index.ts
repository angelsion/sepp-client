import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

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

// Custom APIs for renderer
const api = {
  // 通用请求代理（主进程校验登录态后转发后端）
  request: (payload: RequestPayload): Promise<RequestResult> =>
    ipcRenderer.invoke('http:request', payload),
  // 保存登录态：登录成功后由渲染进程同步，主进程负责持久化
  setAuthState: (user: unknown): Promise<void> => ipcRenderer.invoke('auth:setUser', user),
  // 退出登录：清除主进程持久化的登录态
  logout: (): Promise<void> => ipcRenderer.invoke('auth:logout'),
  // 获取当前登录态（应用启动恢复用）
  getAuthState: (): Promise<unknown> => ipcRenderer.invoke('auth:getState')
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
