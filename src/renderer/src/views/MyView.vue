<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { queryFile, queryUser } from '../api'
import { useUserStore } from '../stores/user'

// 我的页面，对应小程序 pages/my

const router = useRouter()
const userStore = useUserStore()

const user = ref({
  faviconId: '',
  userAccount: '',
  userEmail: '',
  userMobile: '',
  userName: '',
  ziyCode: '',
  userImg: ''
})
const isLoading = ref(false)

const initUserData = async (): Promise<void> => {
  if (!userStore.userInfo?.userId) {
    router.push('/login')
    return
  }
  isLoading.value = true
  try {
    const res = await queryUser()
    if (res && res.length > 0) {
      user.value = { ...user.value, ...res[0] }
      if (res[0].faviconId) {
        const fileRes = await queryFile(String(res[0].faviconId))
        if (fileRes && fileRes.length > 0 && fileRes[0].url) {
          user.value.userImg = String(fileRes[0].url)
        }
      }
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '数据加载失败')
  } finally {
    isLoading.value = false
  }
}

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

onMounted(() => {
  initUserData()
})
</script>

<template>
  <div class="my-page">
    <el-card v-loading="isLoading" shadow="never">
      <div class="user-profile">
        <el-avatar :size="72" :src="user.userImg || undefined">
          {{ user.userName?.slice(0, 1) || 'U' }}
        </el-avatar>
        <div class="user-info">
          <div class="user-name">{{ user.userName || '-' }}</div>
          <div class="user-account">{{ user.userAccount || '-' }}</div>
        </div>
      </div>

      <el-descriptions :column="1" border class="user-descriptions">
        <el-descriptions-item label="账号">{{ user.userAccount || '-' }}</el-descriptions-item>
        <el-descriptions-item label="姓名">{{ user.userName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ user.userEmail || '-' }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ user.userMobile || '-' }}</el-descriptions-item>
        <el-descriptions-item label="ZIY码">{{ user.ziyCode || '-' }}</el-descriptions-item>
      </el-descriptions>

      <div class="logout-wrapper">
        <el-button type="danger" @click="onLogout">退出登录</el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.my-page {
  max-width: 640px;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.user-name {
  font-size: 20px;
  font-weight: 600;
  color: var(--sepp-text-primary);
}

.user-account {
  margin-top: 4px;
  color: var(--sepp-text-secondary);
}

.user-descriptions {
  margin-bottom: 20px;
}

.logout-wrapper {
  display: flex;
  justify-content: center;
}
</style>
