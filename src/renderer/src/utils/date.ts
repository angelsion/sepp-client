// 日期工具，从 sepp-mini/utils/dateTimeUtils.js 迁移（仅保留业务用到的部分）

const padZero = (num: number): string => (num < 10 ? '0' + num : num.toString())

export const formatDate = (
  date: Date | string | number,
  format = 'YYYY-MM-DD HH:mm:ss'
): string => {
  let dateObj: Date
  if (typeof date === 'string') {
    // 兼容 iOS 日期格式，将 '-' 替换为 '/'
    dateObj = new Date(date.replace(/-/g, '/'))
  } else if (typeof date === 'number') {
    dateObj = new Date(date)
  } else {
    dateObj = date
  }
  if (isNaN(dateObj.getTime())) {
    console.error('Invalid Date:', date)
    return 'Invalid Date'
  }
  const replacements: Record<string, string> = {
    YYYY: dateObj.getFullYear().toString(),
    MM: padZero(dateObj.getMonth() + 1),
    DD: padZero(dateObj.getDate()),
    HH: padZero(dateObj.getHours()),
    mm: padZero(dateObj.getMinutes()),
    ss: padZero(dateObj.getSeconds())
  }
  return format.replace(/YYYY|MM|DD|HH|mm|ss/g, (match) => replacements[match])
}

export const getCurrentDateTime = (format?: string): string => {
  return formatDate(new Date(), format || 'YYYY-MM-DD HH:mm:ss')
}

// 计算两个日期之间的工作日天数（不含周末）
export const daysBetweenNoWeek = (startDate: string | Date, endDate: string | Date): number => {
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)
  const end = new Date(endDate)
  end.setHours(0, 0, 0, 0)
  let count = 0
  const currentDate = new Date(start)
  while (currentDate <= end) {
    const dayOfWeek = currentDate.getDay()
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      count++
    }
    currentDate.setDate(currentDate.getDate() + 1)
  }
  return count
}

// 获取指定日期前/后的指定天数的日期
export const addDays = (date: string | Date, days: number, format = 'YYYY-MM-DD'): string => {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return formatDate(d, format)
}
