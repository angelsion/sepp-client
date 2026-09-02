<script setup lang="ts">
// 深色/浅色切换按钮：登录页与主布局共用
import { computed } from 'vue'
import { Moon, Sunny } from '@element-plus/icons-vue'
import { isDark, toggleTheme } from '../utils/theme'

const icon = computed(() => (isDark.value ? Sunny : Moon))
const tip = computed(() => (isDark.value ? '切换到浅色模式' : '切换到深色模式'))
</script>

<template>
  <el-tooltip :content="tip" placement="bottom">
    <button type="button" class="theme-toggle" @click="toggleTheme">
      <el-icon :size="15"><component :is="icon" /></el-icon>
    </button>
  </el-tooltip>
</template>

<style scoped>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  color: var(--sepp-text-primary);
  transition: background-color 0.2s;
}

.theme-toggle:hover {
  background: var(--sepp-hover-bg);
}
</style>
