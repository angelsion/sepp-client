// 业务接口集中封装：统一拼接 userId/productId 公共参数，接口路径与 sepp-mini 一致
import { post, get } from '../utils/api'
import { formatData } from '../utils/format'
import { useUserStore } from '../stores/user'

export interface PageParams {
  pageNum: number
  pageSize: number
  [key: string]: unknown
}

// 后端返回的行数据（字段未知，统一按 Record 处理）
export type RowData = Record<string, unknown>

export interface ListResult {
  list: RowData[]
  total: number
}

const commonParams = (): Record<string, unknown> => {
  const userStore = useUserStore()
  return { userId: userStore.userInfo?.userId, productId: 15 }
}

// 登录
export const normalAuth = (params: Record<string, unknown>): Promise<RowData> =>
  post<RowData>('/sepp/user/normal_auth', params, {
    'content-type': 'application/x-www-form-urlencoded'
  })

// 用户信息 / 人员列表
export const queryUser = (): Promise<RowData[]> => {
  const userStore = useUserStore()
  return post<RowData[]>(`/sepp/user/query?userId=${userStore.userInfo?.userId}`)
}
export const queryPersonnel = (): Promise<RowData[]> =>
  post<RowData[]>(`/sepp/user/query_p?${formatData(commonParams())}`)
export const queryFile = (faviconId: string): Promise<RowData[]> =>
  post<RowData[]>(`/sepp/file/query/${faviconId}?userId=-1&productId=-1`)

// 需求
export const queryReq = (params: Record<string, unknown>): Promise<ListResult> =>
  post<ListResult>(`/sepp/req/query?${formatData({ ...commonParams(), ...params })}`)
export const rowUpdateReq = (
  params: Record<string, unknown>
): Promise<{ code: number; msg?: string }> =>
  post(`/sepp/req/row_update?${formatData(commonParams())}`, params)

// 任务
export const queryCms = (params: Record<string, unknown>): Promise<ListResult> =>
  post<ListResult>(`/sepp/cms/query?${formatData({ ...commonParams(), ...params })}`)
export const createCms = (data: Record<string, unknown>): Promise<number> =>
  post(`/sepp/cms/create?${formatData(commonParams())}`, data)
export const statusUpdateCms = (
  id: number | string,
  status: number
): Promise<{ code: number; msg?: string }> =>
  post(`/sepp/cms/status_update/${id}/${status}?${formatData(commonParams())}`)
export const updateTask = (data: Record<string, unknown>): Promise<ListResult> =>
  post<ListResult>(`/sepp/cms/update?${formatData(commonParams())}`, data)

// 缺陷
export const queryDefect = (params: Record<string, unknown>): Promise<ListResult> =>
  post<ListResult>(`/sepp/defect/query?${formatData({ ...commonParams(), ...params })}`)
export const defectStatusUpdate = (
  data: Record<string, unknown>
): Promise<{ code: number; msg?: string; message?: string }> =>
  post(`/sepp/defect/status_update?${formatData(commonParams())}`, data)

export const getToken = (): Promise<unknown> => get<unknown>('')
