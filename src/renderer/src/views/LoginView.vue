<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user'
import { sha256Hex } from '../utils/crypto'
import ThemeToggle from '../components/ThemeToggle.vue'
// import { getToken } from '../api'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const username = ref('')
const password = ref('')
const isLoading = ref(false)

const toLogin = async (): Promise<void> => {
  // initToken()
  // return
  // 输入验证（与小程序逻辑一致）
  if (!username.value.trim().toUpperCase()) {
    ElMessage.warning('请输入账号')
    return
  }
  if (!password.value.trim()) {
    ElMessage.warning('请输入密码')
    return
  }

  isLoading.value = true
  try {
    const pwd = await sha256Hex(password.value)
    await userStore.login(username.value, pwd)
    // 保存账号密码，供后续功能使用（保存失败不阻断登录）
    try {
      await window.api.setAccount({ account: username.value, password: pwd })
    } catch {
      // 凭证保存失败不影响登录
    }
    ElMessage.success('登录成功')
    const redirect = (route.query.redirect as string) || '/home'
    router.push(redirect)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '网络异常，请重试')
  } finally {
    isLoading.value = false
  }
}
// const initToken = (): void => {
//   getToken()
// }
</script>

<template>
  <div class="login-page">
    <!-- 左侧品牌区 -->
    <div class="login-brand">
      <div class="brand-content">
        <div class="brand-logo">SEPP</div>
        <div class="brand-title">研发管理平台</div>
        <div class="brand-desc">需求 · 缺陷 · 任务，一站式研发协作</div>
      </div>
    </div>

    <!-- 右侧表单区 -->
    <div class="login-form-panel">
      <div class="theme-toggle-pos">
        <ThemeToggle />
      </div>
      <div class="form-container">
        <div class="form-title">欢迎登录</div>
        <div class="form-subtitle">请使用企业账号登录系统</div>
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="账号">
            <el-input
              v-model="username"
              placeholder="请输入账号"
              size="large"
              clearable
              @keyup.enter="toLogin"
            />
          </el-form-item>
          <el-form-item label="密码">
            <el-input
              v-model="password"
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
              @keyup.enter="toLogin"
            />
          </el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login-btn"
            :loading="isLoading"
            @click="toLogin"
          >
            登 录
          </el-button>
        </el-form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  display: flex;
  height: 100vh;
}

/* 左侧品牌区：渐变背景，随窗口自适应拉伸 */
.login-brand {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1f2d3d 0%, #2b4a6f 55%, #409eff 130%);
  color: #fff;
  min-width: 360px;
}

.brand-content {
  text-align: center;
  padding: 40px;
}

.brand-logo {
  font-size: 56px;
  font-weight: 700;
  letter-spacing: 8px;
  margin-bottom: 20px;
}

.brand-title {
  font-size: 26px;
  font-weight: 600;
  margin-bottom: 12px;
}

.brand-desc {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.75);
}

/* 右侧表单区：固定宽度，垂直居中 */
.login-form-panel {
  width: 460px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  background: var(--sepp-bg-panel);
}

.theme-toggle-pos {
  position: absolute;
  top: 16px;
  right: 20px;
}

.form-container {
  width: 320px;
}

.form-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--sepp-text-primary);
  margin-bottom: 8px;
}

.form-subtitle {
  font-size: 14px;
  color: var(--sepp-text-secondary);
  margin-bottom: 32px;
}

.login-btn {
  width: 100%;
  margin-top: 8px;
}
</style>
