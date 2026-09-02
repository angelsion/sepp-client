import { createRouter, createWebHashHistory } from 'vue-router'
import { useUserStore } from '../stores/user'
import MainLayout from '../views/layout/MainLayout.vue'

// 桌面端生产环境为 file:// 协议，必须使用 hash 模式
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue')
    },
    {
      path: '/',
      component: MainLayout,
      children: [
        { path: '', redirect: '/home' },
        { path: 'home', name: 'home', component: () => import('../views/HomeView.vue') },
        { path: 'bug', name: 'bug', component: () => import('../views/BugView.vue') },
        { path: 'task', name: 'task', component: () => import('../views/TaskView.vue') },
        { path: 'my', name: 'my', component: () => import('../views/MyView.vue') }
      ]
    },
    { path: '/:pathMatch(.*)*', redirect: '/home' }
  ]
})

// 路由守卫：未登录访问业务页一律重定向到登录页
router.beforeEach((to) => {
  const userStore = useUserStore()
  if (to.path !== '/login' && !userStore.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.path === '/login' && userStore.isLoggedIn) {
    return { path: '/home' }
  }
  return true
})

export default router
