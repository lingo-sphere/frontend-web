// Chuẩn hóa lớp lỗi API và phân loại lỗi xác thực cho Frontend Web.
import axios from 'axios'

export class ApiRequestError extends Error {
  public readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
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

export function isSessionKickoutMessage(message: string): boolean {
  return (
    message.includes('thiết bị khác') ||
    message.includes('đăng nhập trên một thiết bị')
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
