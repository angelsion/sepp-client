import { defineStore } from 'pinia'

export interface UserInfo {
  userId: number
  userName?: string
  userAccount?: string
  userEmail?: string
  userMobile?: string
  faviconId?: string
  [key: string]: unknown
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
      const res = await window.api.login(account, password)
      if (!res.ok) {
        throw new Error(res.message || '登录失败')
      }
      this.userInfo = res.body as UserInfo
      return this.userInfo
    },
    async logout(): Promise<void> {
      await window.api.logout()
      this.userInfo = null
    }
  }
})
