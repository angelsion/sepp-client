<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown } from '@element-plus/icons-vue'
import { useUserStore } from '../../stores/user'
import ThemeToggle from '../../components/ThemeToggle.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)
const userName = computed(
  () => userStore.userInfo?.userName || userStore.userInfo?.userAccount || ''
)

const onLogout = async (): Promise<void> => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '确认退出', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      confirmButtonClass: 'el-button--danger'
    })
    await userStore.logout()
    ElMessage.success('已退出登录')
    router.push('/login')
  } catch {
    // 取消退出
  }
}
</script>

<template>
  <el-container class="layout">
    <el-aside width="200px" class="layout-aside">
      <div class="layout-logo">SEPP</div>
      <el-menu :default-active="activeMenu" router class="layout-menu">
        <el-menu-item index="/home">需求</el-menu-item>
        <el-menu-item index="/bug">缺陷</el-menu-item>
        <el-menu-item index="/task">任务</el-menu-item>
        <el-menu-item index="/my">我的</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="layout-header">
        <span class="layout-header-title">研发管理平台</span>
        <div class="layout-header-right">
          <ThemeToggle />
          <el-dropdown @command="onLogout">
            <span class="layout-user">
              {{ userName }}
              <el-icon><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout {
  height: 100vh;
}

.layout-aside {
  background: var(--sepp-bg-aside);
  border-right: 1px solid var(--sepp-border-color);
}

.layout-logo {
  height: 56px;
  line-height: 56px;
  text-align: center;
  color: var(--sepp-text-aside);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 2px;
}

.layout-menu {
  border-right: none;
  background: transparent;
  --el-menu-text-color: var(--sepp-text-aside);
  --el-menu-hover-text-color: var(--sepp-text-aside);
  --el-menu-hover-bg-color: var(--sepp-aside-hover-bg);
  --el-menu-active-color: #409eff;
}

.layout-menu :deep(.el-menu-item.is-active) {
  background: var(--sepp-aside-active-bg);
}

.layout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--sepp-border-color);
  background: var(--sepp-bg-header);
}

.layout-header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.layout-header-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--sepp-text-primary);
}

.layout-user {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  color: var(--sepp-text-primary);
  outline: none;
}

.layout-main {
  background: var(--sepp-bg-page);
  overflow: hidden;
}
</style>
