// Chuẩn hóa lớp lỗi API và phân loại lỗi xác thực cho Frontend Web.
import axios from 'axios'

export class ApiRequestError extends Error {
  public readonly status?: number
  public readonly code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

export function getErrorStatus(error: unknown): number | undefined {
  if (error instanceof ApiRequestError) {
    return error.status
  }
  if (axios.isAxiosError(error)) {
    return error.response?.status
  }
  return undefined
}

export function isUnauthorizedError(error: unknown): boolean {
  const status = getErrorStatus(error)
  return status === 401 || status === 403
}

export function isAccountBlockedMessage(message: string): boolean {
  const lower = message.toLowerCase()
  return (
    lower.includes('không còn hoạt động') ||
    lower.includes('bị tạm khóa') ||
    lower.includes('bị khóa') ||
    lower.includes('account blocked')
  )
}

export function isSessionKickoutMessage(message: string): boolean {
  const lower = message.toLowerCase()
  return (
    lower.includes('thiết bị khác') ||
    lower.includes('đăng nhập trên một thiết bị') ||
    isAccountBlockedMessage(message)
  )
}

export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string | string[]; error?: string }>(error)) {
    const rawMsg = error.response?.data?.message ?? error.response?.data?.error ?? error.message
    return Array.isArray(rawMsg) ? rawMsg.join(', ') : String(rawMsg || '')
  }
  if (error instanceof Error) {
    return error.message
  }
  return ''
}
