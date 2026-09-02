// 参数对象序列化为 query 串，与 sepp-mini/utils/util.js 的 formatData 一致
export const formatData = (params: Record<string, unknown>): string => {
  return Object.keys(params)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(params[key]))}`)
    .join('&')
}
