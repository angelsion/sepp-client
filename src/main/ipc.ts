import { ipcMain } from 'electron'
import { proxyRequest, RequestPayload, RequestResult } from './http'
import { clearStoredUser, getStoredUser, setStoredUser, UserInfo } from './store'

// 渲染进程可调用的 IPC 通道注册

const AUTH_URL = '/sepp/user/normal_auth'

export function registerIpc(): void {
  // 登录：密码已在渲染层做 sha256，主进程仅转发并持久化登录态
  ipcMain.handle(
    'auth:login',
    async (_event, account: string, password: string): Promise<RequestResult> => {
      const res = await proxyRequest<{ result?: number; user?: UserInfo; message?: string }>({
        url: AUTH_URL,
        method: 'POST',
        data: { account, password, userId: -1, productId: -1 },
        header: { 'content-type': 'application/x-www-form-urlencoded' }
      })
      if (!res.ok) return res
      const result = res.body?.result
      if (result === 1 && res.body?.user) {
        setStoredUser(res.body.user)
        return { ok: true, body: res.body.user }
      }
      if (result === -1) return { ok: false, code: -1, message: '认证服务出现异常！' }
      return { ok: false, code: -1, message: '用户名密码错误' }
    }
  )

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
