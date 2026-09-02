// 主题管理：html.dark 驱动 element-plus dark css-vars 与页面自定义变量（--sepp-*），
// 用户选择持久化到 localStorage；initTheme 需在应用挂载前调用，避免启动闪白。
import { ref } from 'vue'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'sepp-theme'

const isDark = ref(false)

const applyTheme = (dark: boolean): void => {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
  localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light')
}

// 切换主题（图标按钮点击入口）
export const toggleTheme = (): void => {
  applyTheme(!isDark.value)
}

// 启动时恢复上次选择
export const initTheme = (): void => {
  applyTheme(localStorage.getItem(STORAGE_KEY) === 'dark')
}

export { isDark }
