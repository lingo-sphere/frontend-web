// Store quản lý trạng thái xác thực và thông tin phiên học viên
import { useSyncExternalStore } from 'react'
import { authService } from '@/features/auth/services/auth.service'
import { userService } from '@/features/user/services/user.service'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { isUnauthorizedError } from '@/lib/auth-error'
import { getQueryClient } from '@/config/query.config'
import { settingsStore } from '@/features/settings/store/settings.store'
import { API_CONFIG } from '@/config/api.config'
import type { User, LoginPayload, RegisterPayload, SocialLoginPayload } from '@/types/api.types'
import { tUi } from '@/i18n/ui.text'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  isKickedOut: boolean
  kickoutMessage: string | null
  setKickout: (message: string) => void
  clearKickout: () => void
  setUser: (user: User | null) => void
  login: (payload: LoginPayload) => Promise<void>
  socialLogin: (payload: SocialLoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  verifyEmailOtp: (payload: { email: string; otp: string }) => Promise<void>
  resendVerificationOtp: (payload: { email: string }) => Promise<void>
  forgotPassword: (payload: { email: string }) => Promise<void>
  resetPassword: (payload: { email: string; otp: string; new_password: string }) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
  clearError: () => void
}

interface StoreApi<T> {
  getState: () => T
  getInitialState: () => T
  setState: (updater: Partial<T> | ((state: T) => Partial<T>)) => void
  subscribe: (listener: () => void) => () => void
}

interface UseStore<T> extends StoreApi<T> {
  (): T
  <U>(selector: (state: T) => U): U
}

function create<T>(
  initializer: (
    set: (updater: Partial<T> | ((state: T) => Partial<T>)) => void,
    get: () => T,
  ) => T,
): UseStore<T> {
  let state: T
  const listeners = new Set<() => void>()
  const getState = () => state
  const setState = (updater: Partial<T> | ((state: T) => Partial<T>)) => {
    const next = typeof updater === 'function' ? updater(state) : updater
    state = { ...state, ...next }
    listeners.forEach((listener) => listener())
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  state = initializer(setState, getState)
  const initialState = state

  function useStore(): T
  function useStore<U>(selector: (state: T) => U): U
  function useStore<U>(selector?: (state: T) => U): T | U {
    return useSyncExternalStore(
      subscribe,
      () => (selector ? selector(state) : state),
      () => (selector ? selector(initialState) : initialState),
    )
  }

  useStore.getState = getState
  useStore.getInitialState = () => initialState
  useStore.setState = setState
  useStore.subscribe = subscribe

  return useStore
}

const getInitialStoredUser = () => {
  if (!authService.isAuthenticated()) {
    return null
  }
  const stored = authService.getStoredUser()
  if (stored?.role === 'ADMIN') {
    return null
  }
  return stored
}

export const useAuthStore = create<AuthState>((set) => ({
  user: getInitialStoredUser(),
  isAuthenticated: Boolean(getInitialStoredUser()) && authService.isAuthenticated(),
  isLoading: true,
  error: null,
  isKickedOut: false,
  kickoutMessage: null,

  setKickout: (message: string) => {
    set({ isKickedOut: true, kickoutMessage: message, isAuthenticated: false })
  },

  clearKickout: () => {
    set({ isKickedOut: false, kickoutMessage: null })
  },

  setUser: (user) => {
    if (user?.role === 'ADMIN') {
      storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
      storage.remove(STORAGE_KEYS.USER)
      storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
      storage.session.remove(STORAGE_KEYS.USER)
      set({ user: null, isAuthenticated: false, isLoading: false })
      return
    }
    if (user) {
      if (storage.has(STORAGE_KEYS.ACCESS_TOKEN)) {
        storage.set(STORAGE_KEYS.USER, user)
      } else {
        storage.session.set(STORAGE_KEYS.USER, user)
      }
    }
    set({ user, isAuthenticated: !!user, isLoading: false })
  },

  clearError: () => set({ error: null }),

  login: async (payload) => {
    set({ isLoading: true, error: null, isKickedOut: false, kickoutMessage: null })
    try {
      authService.clearAuthStorage()
      const res = await authService.login(payload)
      if (res.user?.role === 'ADMIN') {
        await authService.logout().catch(() => {})
        storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
        storage.remove(STORAGE_KEYS.USER)
        storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
        storage.session.remove(STORAGE_KEYS.USER)
        set({ user: null, isAuthenticated: false, isLoading: false })
        const adminUrl = API_CONFIG.ADMIN_WEB_URL
        if (adminUrl && typeof window !== 'undefined') {
          window.location.replace(adminUrl)
          return
        }
        throw new Error(tUi('Tài khoản Quản trị viên (ADMIN) không được phép truy cập Client Web. Vui lòng sử dụng hệ thống Admin Web.'))
      }
      let isPremium = Boolean(res.user?.is_premium)
      let profileUser: Partial<User> = {}
      try {
        const profileRes = await userService.getProfile()
        if (profileRes) {
          if (profileRes.is_premium) isPremium = true
          if (profileRes.profile) profileUser = profileRes.profile
        }
      } catch {}
      const finalUser = { ...res.user, ...profileUser, is_premium: isPremium }
      const isRemember = payload.rememberMe !== false && payload.remember_me !== false
      const targetStorage = isRemember ? storage : storage.session
      targetStorage.set(STORAGE_KEYS.USER, finalUser)
      set({
        user: finalUser,
        isAuthenticated: true,
        isLoading: false,
      })
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('lingo_streak_pending_login', 'true')
        window.dispatchEvent(new CustomEvent('lingosphere:login_success', { detail: { timestamp: Date.now() } }))
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Đăng nhập không thành công')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  socialLogin: async (payload) => {
    set({ isLoading: true, error: null, isKickedOut: false, kickoutMessage: null })
    try {
      authService.clearAuthStorage()
      const res = await authService.socialLogin(payload)
      if (res.user?.role === 'ADMIN') {
        await authService.logout().catch(() => {})
        storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
        storage.remove(STORAGE_KEYS.USER)
        storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
        storage.session.remove(STORAGE_KEYS.USER)
        set({ user: null, isAuthenticated: false, isLoading: false })
        const adminUrl = API_CONFIG.ADMIN_WEB_URL
        if (adminUrl && typeof window !== 'undefined') {
          window.location.replace(adminUrl)
          return
        }
        throw new Error(tUi('Tài khoản Quản trị viên (ADMIN) không được phép truy cập Client Web. Vui lòng sử dụng hệ thống Admin Web.'))
      }
      let isPremium = Boolean(res.user?.is_premium)
      let profileUser: Partial<User> = {}
      try {
        const profileRes = await userService.getProfile()
        if (profileRes) {
          if (profileRes.is_premium) isPremium = true
          if (profileRes.profile) profileUser = profileRes.profile
        }
      } catch {}
      const finalUser = { ...res.user, ...profileUser, is_premium: isPremium }
      const isRemember = payload.rememberMe !== false && payload.remember_me !== false
      const targetStorage = isRemember ? storage : storage.session
      targetStorage.set(STORAGE_KEYS.USER, finalUser)
      set({
        user: finalUser,
        isAuthenticated: true,
        isLoading: false,
      })
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('lingo_streak_pending_login', 'true')
        window.dispatchEvent(new CustomEvent('lingosphere:login_success', { detail: { timestamp: Date.now() } }))
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Đăng nhập qua mạng xã hội không thành công')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      storage.remove(STORAGE_KEYS.PLACEMENT_SCORE)
      await authService.register(payload)
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Đăng ký không thành công')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  verifyEmailOtp: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      const res = await authService.verifyEmailOtp(payload)
      set({
        user: res.user,
        isAuthenticated: true,
        isLoading: false,
      })
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('lingo_streak_pending_login', 'true')
        window.dispatchEvent(new CustomEvent('lingosphere:login_success', { detail: { timestamp: Date.now() } }))
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Mã xác thực OTP không chính xác hoặc đã hết hạn')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  resendVerificationOtp: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      await authService.resendVerificationOtp(payload)
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể gửi lại mã xác thực')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  forgotPassword: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      await authService.forgotPassword(payload)
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể gửi yêu cầu đặt lại mật khẩu')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  resetPassword: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      await authService.resetPassword(payload)
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Đặt lại mật khẩu không thành công')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  logout: async () => {
    settingsStore.setAccount(null)
    set({ isLoading: true })
    try {
      await authService.logout()
    } catch {
    } finally {
      authService.clearAuthStorage()
      if (typeof window !== 'undefined') {
        getQueryClient().clear()
      }
      set({ user: null, isAuthenticated: false, isLoading: false, error: null })
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('lingosphere:unauthorized'))
        const path = window.location.pathname
        const isProtected =
          path.startsWith('/home') ||
          path.startsWith('/profile') ||
          path.startsWith('/settings') ||
          path.startsWith('/cart') ||
          path.startsWith('/ai-learning') ||
          path.startsWith('/notes') ||
          path.startsWith('/progress') ||
          path.startsWith('/exam-history') ||
          path.startsWith('/toeic/exam') ||
          path.includes('/exam') ||
          path.startsWith('/practice/mistakes')
        if (isProtected) {
          window.location.href = `/login?returnUrl=${encodeURIComponent(path + window.location.search)}`
        }
      }
    }
  },

  checkAuth: async () => {
    set({ isLoading: true })
    if (!authService.isAuthenticated()) {
      set({ user: null, isAuthenticated: false, isLoading: false })
      return
    }

    const cachedUser = authService.getStoredUser()

    try {
      const user = await authService.getCurrentUser()
      if (user?.role === 'ADMIN') {
        await authService.logout().catch(() => {})
        storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
        storage.remove(STORAGE_KEYS.USER)
        storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
        storage.session.remove(STORAGE_KEYS.USER)
        set({ user: null, isAuthenticated: false })
        const adminUrl = API_CONFIG.ADMIN_WEB_URL
        if (adminUrl && typeof window !== 'undefined') {
          window.location.replace(adminUrl)
        }
        return
      }
      let isPremium = Boolean(
        user?.is_premium ||
          (user?.subscription_expires_at && new Date(user.subscription_expires_at) > new Date())
      )
      let profileUser: Partial<User> = {}
      let profileExpiresAt: string | null = null
      let profilePlan: string | null = null
      try {
        const profileRes = await userService.getProfile()
        if (profileRes) {
          if (
            profileRes.is_premium ||
            profileRes.profile?.is_premium ||
            (profileRes.subscription_expires_at && new Date(profileRes.subscription_expires_at) > new Date())
          ) {
            isPremium = true
          }
          if (profileRes.profile) profileUser = profileRes.profile
          profileExpiresAt = profileRes.subscription_expires_at || profileRes.profile?.subscription_expires_at || null
          profilePlan = profileRes.subscription_plan || profileRes.profile?.subscription_plan || null
        }
      } catch {}
      const finalUser = {
        ...user,
        ...profileUser,
        is_premium: isPremium,
        subscription_expires_at: profileExpiresAt || profileUser?.subscription_expires_at || user?.subscription_expires_at || null,
        subscription_plan: profilePlan || profileUser?.subscription_plan || user?.subscription_plan || null,
      } as User
      if (storage.has(STORAGE_KEYS.ACCESS_TOKEN)) {
        storage.set(STORAGE_KEYS.USER, finalUser)
      } else {
        storage.session.set(STORAGE_KEYS.USER, finalUser)
      }
      set({ user: finalUser, isAuthenticated: true })
    } catch (err: unknown) {
      if (isUnauthorizedError(err) || !authService.isAuthenticated()) {
        authService.clearAuthStorage()
        set({ user: null, isAuthenticated: false })
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('lingosphere:unauthorized'))
        }
      } else if (cachedUser && cachedUser.role !== 'ADMIN') {
        set({ user: cachedUser, isAuthenticated: true })
      } else {
        set({ isAuthenticated: true })
      }
    } finally {
      set({ isLoading: false })
    }
  },
}))
