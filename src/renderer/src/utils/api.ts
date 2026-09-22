// 请求封装：与 sepp-mini/utils/request.js 的 get/post/put/remove 同签名。
// dev 模式由渲染进程直连 vite 代理发请求（F12 Network 面板可见、可调试），
// 生产模式经 preload 暴露的 window.api.request 走主进程代理（规避 file:// 下的 CORS）。
// 401 时统一清理登录态并跳转登录页。
import router from '../router'
import { useUserStore } from '../stores/user'

export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export interface RequestOptions {
  method: RequestMethod
  data?: Record<string, unknown> | unknown[]
  header?: Record<string, string>
}

interface ProxyResult<T = unknown> {
  ok: boolean
  body?: T
  code?: number
  message?: string
}

// 登录接口（本地登录态校验需放行；拦截逻辑调试期间暂时注释）
// const AUTH_URL = '/sepp/user/normal_auth'

const isDev = import.meta.env.DEV

// 与主进程 http.ts 的 buildBody 一致：表单格式序列化为 urlencoded，其余序列化为 JSON
const isFormEncoded = (header?: Record<string, string>): boolean => {
  const contentType = header?.['content-type'] || header?.['Content-Type'] || ''
  return contentType.includes('application/x-www-form-urlencoded')
}

function buildBody(
  method: RequestMethod,
  data: unknown,
  header?: Record<string, string>
): string | undefined {
  if (method === 'GET' || data === undefined || data === null) return undefined
  if (isFormEncoded(header)) {
    return new URLSearchParams(data as Record<string, string>).toString()
  }
  return typeof data === 'string' ? data : JSON.stringify(data)
}

// JSON body 未显式指定 content-type 时补默认头（避免 fetch 自动加 text/plain）
function buildHeaders(
  header: Record<string, string> | undefined,
  body?: string
): Record<string, string> {
  const headers = { ...(header ?? {}) }
  const hasContentType = !!headers['content-type'] || !!headers['Content-Type']
  if (body !== undefined && !isFormEncoded(headers) && !hasContentType) {
    headers['content-type'] = 'application/json;charset=UTF-8'
  }
  return headers
}

// dev 直连：请求发到渲染进程自身（相对路径 /sepp 由 vite 代理转发），F12 Network 可见
async function directRequest<T = unknown>(
  url: string,
  options: RequestOptions
): Promise<ProxyResult<T>> {
  // GET 参数拼到 query（与 wx.request 行为一致）
  let fullUrl = url
  if (options.method === 'GET' && options.data) {
    const qs = new URLSearchParams(options.data as Record<string, string>).toString()
    fullUrl = `${url}${url.includes('?') ? '&' : '?'}${qs}`
  }
  try {
    const body = buildBody(options.method, options.data, options.header)
    const response = await fetch(fullUrl, {
      method: options.method,
      headers: buildHeaders(options.header, body),
      body
    })
    const text = await response.text()
    let resBody: unknown = text
    try {
      resBody = JSON.parse(text)
    } catch {
      // 非 JSON 响应原样返回文本
    }
    if (!response.ok) {
      return { ok: false, code: response.status, message: `请求失败（HTTP ${response.status}）` }
    }
    return { ok: true, body: resBody as T }
  } catch {
    return { ok: false, code: -1, message: '网络异常，请重试' }
  }
}

const request = async <T = unknown>(url: string, options: RequestOptions): Promise<T> => {
  // 未登录拦截（与主进程 http:request 一致，登录接口放行）
  const userStore = useUserStore()
  // if (!userStore.userInfo?.userId && url !== AUTH_URL) {
  //   userStore.userInfo = null
  //   router.push('/login')
  //   throw new Error('未登录')
  // }
  console.log('urlurl:', url)

  const res = isDev
    ? await directRequest<T>(url, options)
    : await window.api.request({
        url,
        method: options.method,
        data: options.data,
        header: options.header
      })
  if (!res.ok) {
    if (res.code === 401) {
      userStore.userInfo = null
      router.push('/login')
    }
    throw new Error(res.message || '网络异常，请重试')
  }
  return res.body as T
}

export const get = <T = unknown>(
  url: string,
  data: Record<string, unknown> = {},
  header = {}
): Promise<T> => request<T>(url, { method: 'GET', data, header })

export const post = <T = unknown>(
  url: string,
  data: Record<string, unknown> | unknown[] = {},
  header = {}
): Promise<T> => request<T>(url, { method: 'POST', data, header })

export const put = <T = unknown>(
  url: string,
  data: Record<string, unknown> = {},
  header = {}
): Promise<T> => request<T>(url, { method: 'PUT', data, header })

// 不能声明 DELETE（关键字）
export const remove = <T = unknown>(
  url: string,
  data: Record<string, unknown> = {},
  header = {}
): Promise<T> => request<T>(url, { method: 'DELETE', data, header })
