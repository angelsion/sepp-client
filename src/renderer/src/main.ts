import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
// 深色模式变量（html.dark 时生效）
import 'element-plus/theme-chalk/dark/css-vars.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

import App from './App.vue'
import router from './router'
import { useUserStore } from './stores/user'
import { initTheme } from './utils/theme'

// 恢复主题选择（挂载前，避免闪白）
initTheme()

const app = createApp(App)

app.use(createPinia())
app.use(ElementPlus, { locale: zhCn })

// 先恢复登录态再启用路由：vue-router 安装时会立即触发初始导航，
// 若此时登录态尚未恢复，守卫会误判未登录而把启动路径导向登录页。
const userStore = useUserStore()
userStore
  .init()
  .catch(() => {
    // 恢复失败按未登录处理，由路由守卫导向登录页
  })
  .finally(() => {
    app.use(router)
    app.mount('#app')
  })
