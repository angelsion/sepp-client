import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

// 登录态等本地配置的轻量 JSON 持久化（userData/sepp-config.json）

let configPath = ''
let cache: Record<string, unknown> | null = null

function filePath(): string {
  if (!configPath) {
    configPath = join(app.getPath('userData'), 'sepp-config.json')
  }
  return configPath
}

function read(): Record<string, unknown> {
  if (cache) return cache
  try {
    if (existsSync(filePath())) {
      cache = JSON.parse(readFileSync(filePath(), 'utf-8'))
    }
  } catch {
    // 文件损坏时重置
  }
  cache = cache || {}
  return cache
}

function write(): void {
  try {
    const dir = join(app.getPath('userData'))
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    writeFileSync(filePath(), JSON.stringify(cache, null, 2), 'utf-8')
  } catch (err) {
    console.error('写入配置失败:', err)
  }
}

export function getConfig<T>(key: string): T | undefined {
  return read()[key] as T | undefined
}

export function setConfig(key: string, value: unknown): void {
  read()[key] = value
  write()
}

export function removeConfig(key: string): void {
  if (key in read()) {
    delete read()[key]
    write()
  }
}

// 登录态操作
export interface UserInfo {
  userId: number
  userName?: string
  userAccount?: string
  userEmail?: string
  userMobile?: string
  faviconId?: string
  [key: string]: unknown
}

export const getStoredUser = (): UserInfo | undefined => getConfig<UserInfo>('userInfo')

export const setStoredUser = (user: UserInfo): void => setConfig('userInfo', user)

export const clearStoredUser = (): void => removeConfig('userInfo')

// 登录凭证（账号密码）：登录成功后保存，供后续功能使用；退出登录不清除
export interface AccountInfo {
  account: string
  password: string
}

export const getStoredAccount = (): AccountInfo | undefined => getConfig<AccountInfo>('accountInfo')

export const setStoredAccount = (info: AccountInfo): void => setConfig('accountInfo', info)
