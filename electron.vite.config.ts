import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [vue()],
    server: {
      proxy: {
        // dev 模式渲染进程直连，经 vite 转发到后端（与 main/config.ts 的 API_HOST 保持一致）
        '/sepp': {
          target: 'https://erpm-nx-dev.dev.jztweb.com',
          changeOrigin: true,
          secure: false
        }
      }
    }
  }
})
