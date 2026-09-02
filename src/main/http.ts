import { net } from 'electron'
import { API_HOST, REQUEST_TIMEOUT } from './config'

// HTTP 代理：渲染进程经 IPC 转发请求，由主进程统一发往后端，
// 避免 file:// 场景下的 CORS 限制，登录态与凭证由主进程集中管理。

export interface RequestPayload {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: unknown
  header?: Record<string, string>
}

export interface RequestResult<T = unknown> {
  ok: boolean
  body?: T
  code?: number
  message?: string
}

const isFormEncoded = (header?: Record<string, string>): boolean => {
  const contentType = header?.['content-type'] || header?.['Content-Type'] || ''
  return contentType.includes('application/x-www-form-urlencoded')
}

function buildBody({ method, data, header }: RequestPayload): string | undefined {
  if (method === 'GET' || data === undefined || data === null) return undefined
  // 与 wx.request 行为一致：表单格式序列化为 urlencoded，其余序列化为 JSON
  if (isFormEncoded(header)) {
    return new URLSearchParams(data as Record<string, string>).toString()
  }
  return typeof data === 'string' ? data : JSON.stringify(data)
}

// JSON body 未显式指定 content-type 时补默认头（避免 net.fetch 自动加 text/plain）
function buildHeaders(header: Record<string, string>, body?: string): Record<string, string> {
  const headers = { ...header }
  const hasContentType = !!headers['content-type'] || !!headers['Content-Type']
  if (body !== undefined && !isFormEncoded(headers) && !hasContentType) {
    headers['content-type'] = 'application/json;charset=UTF-8'
  }
  return headers
}

export async function proxyRequest<T = unknown>(
  payload: RequestPayload
): Promise<RequestResult<T>> {
  const { url, method = 'POST', header = {} } = payload
  const fullUrl = url.startsWith('http') ? url : `${API_HOST}${url}`
  const body = buildBody(payload)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)

  try {
    const response = await net.fetch(fullUrl, {
      method,
      headers: buildHeaders(header, body),
      body,
      signal: controller.signal
    })
    // 请求日志（渲染进程 DevTools 看不到请求，统一在主进程打印，终端可见）
    console.log(`[http] ${method} ${fullUrl} -> ${response.status}`)
    const text = await response.text()
    let resBody: unknown = text
    try {
      resBody = JSON.parse(text)
    } catch {
      // 非 JSON 响应原样返回文本
    }
    return { ok: true, body: resBody as T }
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'AbortError' ? '请求超时' : '网络异常，请重试'
    return { ok: false, code: -1, message }
  } finally {
    clearTimeout(timer)
  }
}
