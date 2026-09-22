import { defineStore } from 'pinia'
import { normalAuth } from '../api'

export interface UserInfo {
  userId: number
  userName?: string
  userAccount?: string
  userEmail?: string
  userMobile?: string
  faviconId?: string
  [key: string]: unknown
}

// 登录接口返回结构
interface LoginResult {
  result?: number
  user?: UserInfo
}

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: null as UserInfo | null
  }),
  getters: {
    isLoggedIn: (state) => !!state.userInfo?.userId
  },
  actions: {
    // 应用启动时从主进程恢复登录态
    async init(): Promise<void> {
      const user = (await window.api.getAuthState()) as UserInfo | undefined
      this.userInfo = user || null
    },
    setUser(user: UserInfo): void {
      this.userInfo = user
    },
    async login(account: string, password: string): Promise<UserInfo> {
      // 走统一请求封装：dev 模式渲染进程直连（F12 Network 可见），生产模式主进程代理
      const res = (await normalAuth({
        account,
        password,
        userId: -1,
        productId: -1
      })) as LoginResult
      if (res?.result !== 1 || !res?.user) {
        throw new Error(res?.result === -1 ? '认证服务出现异常！' : '用户名密码错误')
      }
      this.userInfo = res.user
      // 同步登录态到主进程持久化（应用启动恢复用）
      await window.api.setAuthState(res.user)
      return res.user
    },
    async logout(): Promise<void> {
      await window.api.logout()
      this.userInfo = null
    }
  }
})
