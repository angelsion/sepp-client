import { ipcMain } from 'electron'
import { proxyRequest, RequestPayload, RequestResult } from './http'
import {
  AccountInfo,
  clearStoredUser,
  getStoredAccount,
  getStoredUser,
  setStoredAccount,
  setStoredUser,
  UserInfo
} from './store'

// 渲染进程可调用的 IPC 通道注册

const AUTH_URL = '/sepp/user/normal_auth'

export function registerIpc(): void {
  // 保存登录态：登录请求由渲染进程发起（统一请求封装），成功后同步到主进程持久化
  ipcMain.handle('auth:setUser', (_event, user: UserInfo) => {
    setStoredUser(user)
  })

  // 保存登录凭证（账号 + 密码）：登录成功后由渲染进程同步，供后续功能使用
  ipcMain.handle('auth:setAccount', (_event, info: AccountInfo) => {
    setStoredAccount(info)
  })

  // 读取已保存的登录凭证
  ipcMain.handle('auth:getAccount', (): AccountInfo | undefined => getStoredAccount())

  // 退出登录：清除本地登录态
  ipcMain.handle('auth:logout', () => {
    clearStoredUser()
  })

  // 获取当前登录态（应用启动时恢复用）
  ipcMain.handle('auth:getState', (): UserInfo | undefined => getStoredUser())

  // 通用请求代理：未登录时拦截（等价于小程序 request.js 的本地登录态校验）
  ipcMain.handle(
    'http:request',
    async (_event, payload: RequestPayload): Promise<RequestResult> => {
      const user = getStoredUser()
      if (!user?.userId && payload.url !== AUTH_URL) {
        return { ok: false, code: 401, message: '未登录' }
      }
      return proxyRequest(payload)
    }
  )
}
