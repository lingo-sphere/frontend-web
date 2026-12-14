// Service API client kết nối backend hỗ trợ đa ngôn ngữ, correlation id và làm mới token an toàn.
import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import i18n from '@/i18n/i18n.config'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import {
  ApiRequestError,
  extractErrorMessage,
  getErrorStatus,
  isAccountBlockedMessage,
  isSessionKickoutMessage,
  isUnauthorizedError,
} from '@/lib/auth-error'
import { coordinateTokenRefresh } from '@/lib/refresh-lock'
import type { ApiResponse } from '@/types/api.types'
import type { ZodType } from 'zod'
import { tUi } from '@/i18n/ui.text'

export { ApiRequestError }

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'x-client-app': 'web',
  },
})

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = readStoredAccessToken()
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    if (config.headers && !config.headers['x-correlation-id']) {
      config.headers['x-correlation-id'] = `trace_web_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

function readStoredAccessToken(): string | null {
  return (
    storage.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.session.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.cookie.get(STORAGE_KEYS.ACCESS_TOKEN)
  )
}

function clearAllAuthTokens(): void {
  storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.remove(STORAGE_KEYS.USER)
  storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.session.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.session.remove(STORAGE_KEYS.USER)
  storage.cookie.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.cookie.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.cookie.remove('refresh_token')
  storage.cookie.remove('access_token')
  storage.cookie.remove(STORAGE_KEYS.USER)
  storage.cookie.remove(STORAGE_KEYS.IS_PRIVILEGED)
}

function decodeJwtUserId(token?: string | null): string | null {
  if (!token) return null
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64)) as { user_id?: string; sub?: string }
    return payload?.user_id || payload?.sub || null
  } catch {
    return null
  }
}

export async function refreshAuthToken(failedAccessToken?: string | null): Promise<string | null> {
  return coordinateTokenRefresh(
    'lingosphere_web_token_refresh',
    failedAccessToken ?? null,
    readStoredAccessToken,
    async () => {
      const storedRefreshToken =
        storage.cookie.get(STORAGE_KEYS.REFRESH_TOKEN) ||
        storage.get<string>(STORAGE_KEYS.REFRESH_TOKEN)
      const refreshHeaders: Record<string, string> = {
        'x-client-app': 'web',
      }
      if (storedRefreshToken) {
        refreshHeaders['x-refresh-token'] = storedRefreshToken
      }

      const res = await axios.post<ApiResponse<{ access_token: string; refresh_token?: string }>>(
        `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN}`,
        {},
        {
          headers: refreshHeaders,
          withCredentials: true,
        },
      )

      const responseData = res.data as unknown as {
        data?: { access_token?: string; refresh_token?: string }
        access_token?: string
        refresh_token?: string
      }
      const tokenPayload = responseData?.data || responseData
      const newAccessToken = tokenPayload?.access_token
      const newRefreshToken = tokenPayload?.refresh_token

      if (newAccessToken) {
        const storedUser =
          storage.get<{ user_id?: string }>(STORAGE_KEYS.USER) ||
          storage.session.get<{ user_id?: string }>(STORAGE_KEYS.USER)
        const expectedUserId = storedUser?.user_id || decodeJwtUserId(failedAccessToken)
        const refreshedUserId = decodeJwtUserId(newAccessToken)
        if (expectedUserId && refreshedUserId && expectedUserId !== refreshedUserId) {
          return null
        }

        const isRemember =
          storage.has(STORAGE_KEYS.ACCESS_TOKEN) ||
          storage.has(STORAGE_KEYS.USER) ||
          (!storage.session.has(STORAGE_KEYS.ACCESS_TOKEN) && !storage.session.has(STORAGE_KEYS.USER))

        if (isRemember) {
          storage.set(STORAGE_KEYS.ACCESS_TOKEN, newAccessToken)
          storage.cookie.set(STORAGE_KEYS.ACCESS_TOKEN, newAccessToken, { days: 1 })
        } else {
          storage.session.set(STORAGE_KEYS.ACCESS_TOKEN, newAccessToken)
          storage.cookie.set(STORAGE_KEYS.ACCESS_TOKEN, newAccessToken)
        }

        if (newRefreshToken) {
          if (isRemember) {
            storage.cookie.set(STORAGE_KEYS.REFRESH_TOKEN, newRefreshToken, { days: 7 })
          } else {
            storage.cookie.set(STORAGE_KEYS.REFRESH_TOKEN, newRefreshToken)
          }
          storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
          storage.session.remove(STORAGE_KEYS.REFRESH_TOKEN)
        }

        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('lingosphere:token_refreshed', { detail: { accessToken: newAccessToken } }),
          )
        }
        return newAccessToken
      }
      return null
    },
  )
}

apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  async (error: AxiosError<{ message?: string | string[]; error?: string; statusCode?: number; code?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && originalRequest) {
      const rawMsg = error.response.data?.message
      const errorMsg = Array.isArray(rawMsg) ? rawMsg.join(', ') : (rawMsg || '')
      const isKickout = isSessionKickoutMessage(errorMsg)

      const isAuthEndpoint =
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.LOGIN) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REGISTER) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_OTP) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_TOKEN) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN)

      if (isKickout && !isAuthEndpoint) {
        clearAllAuthTokens()
        const isBlocked = isAccountBlockedMessage(errorMsg)
        const resolvedMsg = isBlocked
          ? tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
          : errorMsg || tUi('Phiên đăng nhập đã bị đăng xuất từ thiết bị khác')
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('lingosphere:session_terminated', {
              detail: {
                message: resolvedMsg,
                reason: isBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE',
              },
            }),
          )
        }
        return Promise.reject(new ApiRequestError(resolvedMsg, 401))
      }

      if (isAuthEndpoint) {
        return Promise.reject(new ApiRequestError(errorMsg || tUi('Thông tin xác thực không chính xác'), 401))
      }

      const existingAccessToken = readStoredAccessToken()
      const existingRefreshToken =
        storage.cookie.get(STORAGE_KEYS.REFRESH_TOKEN) ||
        storage.get(STORAGE_KEYS.REFRESH_TOKEN) ||
        storage.session.get(STORAGE_KEYS.REFRESH_TOKEN)

      if (!existingAccessToken && !existingRefreshToken) {
        return Promise.reject(new ApiRequestError(errorMsg || i18n.t('auth.loginFailed'), 401))
      }

      if (!originalRequest._retry) {
        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject })
          })
            .then((token) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`
              }
              return apiClient(originalRequest)
            })
            .catch((err) => Promise.reject(err))
        }

        originalRequest._retry = true
        isRefreshing = true

        const authHeader = originalRequest.headers?.Authorization
        const failedAccessToken =
          typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
            ? authHeader.slice(7)
            : null

        try {
          const newAccessToken = await refreshAuthToken(failedAccessToken)
          if (newAccessToken) {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            }
            processQueue(null, newAccessToken)
            return apiClient(originalRequest)
          } else {
            throw new ApiRequestError('Invalid token response structure', 401)
          }
        } catch (refreshError: unknown) {
          const refreshMsg = extractErrorMessage(refreshError)
          const refreshStatus = getErrorStatus(refreshError)

          if (isSessionKickoutMessage(refreshMsg)) {
            const isBlocked = isAccountBlockedMessage(refreshMsg)
            const kickoutErr = new ApiRequestError(
              isBlocked
                ? tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
                : refreshMsg || tUi('Tài khoản của bạn vừa được đăng nhập trên một thiết bị khác. Bạn đã bị đăng xuất.'),
              401,
            )
            processQueue(kickoutErr, null)
            clearAllAuthTokens()
            if (typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('lingosphere:session_terminated', {
                  detail: {
                    message: kickoutErr.message,
                    reason: isBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE',
                  },
                }),
              )
            }
            return Promise.reject(kickoutErr)
          }

          if (isUnauthorizedError(refreshError)) {
            const sessionExpiredError = new ApiRequestError(tUi('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'), 401)
            processQueue(sessionExpiredError, null)
            clearAllAuthTokens()
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('lingosphere:unauthorized'))
            }
            return Promise.reject(sessionExpiredError)
          }

          const transientError = new ApiRequestError(
            refreshMsg || i18n.t('errors.networkErrorDesc'),
            refreshStatus,
          )
          processQueue(transientError, null)
          return Promise.reject(transientError)
        } finally {
          isRefreshing = false
        }
      }
    }

    const rawError = error.response?.data?.message || error.response?.data?.error || error.response?.data || error.message
    const rawStr = Array.isArray(rawError) ? rawError.join(', ') : String(rawError || '')

    let cleanMessage = rawStr
    if (error.response?.status === 404) {
      cleanMessage = i18n.t('errors.notFoundDesc')
    } else if (
      (error.response?.status ?? 0) >= 500 ||
      cleanMessage.includes('Cast to ObjectId') ||
      cleanMessage.includes('CastError') ||
      cleanMessage.includes('MongoServerError') ||
      cleanMessage.includes('E11000 duplicate key')
    ) {
      cleanMessage = i18n.t('errors.systemBusy')
    } else if (
      !cleanMessage ||
      cleanMessage.includes('ECONNREFUSED') ||
      cleanMessage.includes('is unavailable') ||
      cleanMessage.includes('Network Error') ||
      cleanMessage.includes('Failed to fetch') ||
      cleanMessage.includes('ENOTFOUND')
    ) {
      cleanMessage = i18n.t('errors.networkErrorDesc')
    } else if (cleanMessage.includes('timeout') || cleanMessage.includes('ETIMEDOUT')) {
      cleanMessage = i18n.t('errors.timeoutError')
    } else if (cleanMessage.includes('Internal server error') || cleanMessage.includes('Internal Server Error')) {
      cleanMessage = i18n.t('errors.systemBusy')
    } else if (cleanMessage.includes('<!DOCTYPE') || cleanMessage.includes('<html')) {
      cleanMessage = i18n.t('errors.serviceUnavailable')
    } else if (cleanMessage.includes('Request failed with status code 401')) {
      cleanMessage = i18n.t('auth.loginFailed')
    } else if (cleanMessage.includes('Request failed with status code 403')) {
      cleanMessage = i18n.t('errors.forbiddenDesc')
    } else if (cleanMessage.includes('Request failed with status code 404')) {
      cleanMessage = i18n.t('errors.notFoundDesc')
    }

    const rawCode = error.response?.data?.code
    return Promise.reject(new ApiRequestError(cleanMessage, error.response?.status, rawCode))
  },
)

function parseWithSchema<T>(data: unknown, schema?: ZodType<T>, endpoint = ''): T {
  if (!schema) return data as T

  if (data === '' || data === null || data === undefined) {
    return [] as unknown as T
  }

  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const obj = data as Record<string, unknown>
    const arrayKeys = ['items', 'data', 'results', 'decks', 'vocabularies', 'lexical_items']
    for (const key of arrayKeys) {
      const nestedArray = obj[key]
      if (nestedArray && Array.isArray(nestedArray)) {
        const parsed = schema.safeParse(nestedArray)
        if (parsed.success) return parsed.data
      }
    }

    const schemaStr = schema.toString().toLowerCase()
    if (schemaStr.includes('array') || schemaStr.includes('list')) {
      console.warn(`[parseWithSchema] No array found in response for ${endpoint}, returning empty array`)
      return [] as unknown as T
    }
  }

  const parsed = schema.safeParse(data)
  if (parsed.success) return parsed.data

  const errorDetails = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
    .join('; ')
  console.error(`[ZodValidationError] Endpoint ${endpoint}: ${errorDetails}`, parsed.error.issues)
  throw new Error(tUi('Dữ liệu từ máy chủ không đúng định dạng. Vui lòng thử lại sau.'))
}

export const api = {
  async get<T>(url: string, params?: Record<string, unknown>, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.get<ApiResponse<T> | T>(url, { params })
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async post<T>(url: string, data?: unknown, schema?: ZodType<T>, config?: AxiosRequestConfig): Promise<T> {
    const res = await apiClient.post<ApiResponse<T> | T>(url, data, config)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async postForm<T>(url: string, data: FormData): Promise<T> {
    // Let the browser generate the multipart boundary instead of inheriting JSON headers.
    const res = await apiClient.post<ApiResponse<T> | T>(url, data, { headers: { 'Content-Type': undefined } })
    return ((res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : res.data) as T
  },

  async put<T>(url: string, data?: unknown, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.put<ApiResponse<T> | T>(url, data)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async patch<T>(url: string, data?: unknown, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.patch<ApiResponse<T> | T>(url, data)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async delete<T>(url: string, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.delete<ApiResponse<T> | T>(url)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async upload<T>(
    url: string,
    file: File | Blob,
    additionalData?: Record<string, string>,
    onProgress?: (percent: number, loaded: number, total: number) => void,
    schema?: ZodType<T>
  ): Promise<T> {
    const formData = new FormData()
    const fileName = file instanceof File ? file.name : 'audio_recording.webm'
    formData.append('file', file, fileName)
    if (additionalData) {
      Object.entries(additionalData).forEach(([k, v]) => formData.append(k, v))
    }
    const fileSize = file instanceof File ? file.size : file.size || 0
    const res = await apiClient.post<ApiResponse<T> | T>(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        const loaded = progressEvent.loaded
        const total = progressEvent.total || fileSize
        if (total > 0) {
          const percent = Math.min(99, Math.round((loaded * 100) / total))
          onProgress?.(percent, loaded, total)
        }
      },
    })
    onProgress?.(100, fileSize, fileSize)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },
}
