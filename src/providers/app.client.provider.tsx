// Component cung cấp context tổng thể, xác thực và cấu hình giao diện cho toàn bộ web app
'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { useTranslation } from 'react-i18next'
import { ConfigProvider, theme as antdTheme } from 'antd'
import viVN from 'antd/locale/vi_VN'
import enUS from 'antd/locale/en_US'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import 'dayjs/locale/en'
import { initClientLanguage } from '@/i18n/i18n.config'
import { TooltipProvider } from '@/components/tooltip'
import { AppProvider, useAppTheme } from '@/contexts/app.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { authService } from '@/features/auth/services/auth.service'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { Modal } from '@/components/modal'
import { Button } from '@/components/button'
import { PersistentLayout } from '@/layouts/persistent.layout'
import { ToastContainer } from '@/components/toast.container'
import { StreakCelebrationModal } from '@/components/streak-celebration-modal'
import { useStreakNotification } from '@/hooks/use-streak-notification'
import { useSettingsSync } from '@/features/settings/hooks/use.settings.sync'
import { syncSavedVocabularyCache } from '@/features/vocabulary/services/vocabulary.service'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const GOOGLE_CLIENT_ID = API_CONFIG.GOOGLE_CLIENT_ID ?? ''

interface AppClientProviderProps {
  children: ReactNode
}

interface AntdWebThemeWrapperProps {
  currentLanguage: 'vi' | 'en'
  children: ReactNode
}

function AntdWebThemeWrapper({ currentLanguage, children }: AntdWebThemeWrapperProps) {
  const { theme } = useAppTheme()
  const isDark = theme === 'dark'

  const themeConfig = useMemo(
    () => ({
      algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: isDark ? '#4F46E5' : '#2B35CE',
        borderRadius: 12,
        colorBgContainer: isDark ? '#0b1329' : '#ffffff',
        colorBgElevated: isDark ? '#131f37' : '#ffffff',
        colorBorder: isDark ? '#1e293b' : '#e2e8f0',
        colorText: isDark ? '#f8fafc' : '#0f172a',
      },
      components: {
        Table: {
          headerBg: isDark ? '#131f37' : '#f8fafc',
          headerColor: isDark ? '#f8fafc' : '#0f172a',
          rowHoverBg: isDark ? '#1e293b' : '#f1f5f9',
          borderColor: isDark ? '#1e293b' : '#e2e8f0',
        },
        Modal: {
          contentBg: isDark ? '#0b1329' : '#ffffff',
          headerBg: isDark ? '#0b1329' : '#ffffff',
        },
        Select: {
          colorBgContainer: isDark ? '#0b1329' : '#ffffff',
          colorBgElevated: isDark ? '#131f37' : '#ffffff',
          optionSelectedBg: isDark ? '#1e1b4b' : '#EEF2FF',
        },
        Dropdown: {
          colorBgElevated: isDark ? '#131f37' : '#ffffff',
        },
        Popover: {
          colorBgElevated: isDark ? '#131f37' : '#ffffff',
        },
        DatePicker: {
          colorBgElevated: isDark ? '#131f37' : '#ffffff',
        },
      },
    }),
    [isDark]
  )

  return (
    <ConfigProvider
      locale={currentLanguage === 'vi' ? viVN : enUS}
      theme={themeConfig}
    >
      {children}
    </ConfigProvider>
  )
}

export function AppClientProvider({ children }: AppClientProviderProps) {
  useUiLanguage()
  const { i18n, t } = useTranslation()
  const currentLanguage = ((i18n.language || 'vi').toLowerCase().startsWith('en') ? 'en' : 'vi') as 'vi' | 'en'
  const user = useAuthStore((s) => s.user)
  const checkAuth = useAuthStore((s) => s.checkAuth)
  const setUser = useAuthStore((s) => s.setUser)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [kickoutMessage, setKickoutMessage] = useState<string | null>(null)
  const [kickoutReason, setKickoutReason] = useState<'ACCOUNT_BLOCKED' | 'OTHER_DEVICE'>('OTHER_DEVICE')
  const [streamVersion, setStreamVersion] = useState<number>(0)
  const { celebration, closeCelebration } = useStreakNotification()
  useSettingsSync()
  const lastVerifiedAt = useRef<number>(0)
  const isAdmin = user?.role === 'ADMIN'

  useEffect(() => {
    if (isAdmin) {
      storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
      storage.remove(STORAGE_KEYS.USER)
      storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
      storage.session.remove(STORAGE_KEYS.USER)
      storage.cookie.remove(STORAGE_KEYS.IS_PRIVILEGED)
      setUser(null)
      const adminUrl = API_CONFIG.ADMIN_WEB_URL
      if (adminUrl && typeof window !== 'undefined') {
        window.location.replace(adminUrl)
      }
    }
  }, [isAdmin, setUser])

  useEffect(() => {
    initClientLanguage()
  }, [])

  useEffect(() => {
    dayjs.locale(currentLanguage)
  }, [currentLanguage])

  const triggerKickout = (message?: string, reason?: string) => {
    if (typeof window === 'undefined') return
    const lower = (message || '').toLowerCase()
    const isAccountBlocked =
      reason === 'ACCOUNT_BLOCKED' ||
      lower.includes('bị tạm khóa') ||
      lower.includes('bị khóa') ||
      lower.includes('không còn hoạt động') ||
      lower.includes('account blocked') ||
      lower.includes('suspended')

    if (!isAccountBlocked && Date.now() - lastVerifiedAt.current < 10000) {
      checkAuth()
      return
    }
    const finalMsg = isAccountBlocked
      ? message && message.toLowerCase().includes('khóa')
        ? message
        : tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
      : message ||
        t('common.sessionTerminatedDesc') ||
        tUi('Tài khoản của bạn vừa được đăng nhập trên một thiết bị khác. Bạn đã bị đăng xuất.')
    setKickoutReason(isAccountBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE')
    useAuthStore.getState().setKickout(finalMsg)
    authService.clearAuthStorage()
    setUser(null)
    setKickoutMessage(finalMsg)
  }

  useEffect(() => {
    checkAuth()

    const handleLoginSuccess = () => {
      lastVerifiedAt.current = Date.now()
      setKickoutMessage(null)
    }

    let channel: BroadcastChannel | null = null
    try {
      channel = new BroadcastChannel('lingo_auth_channel')
      channel.onmessage = (event) => {
        if (event.data?.type === 'EMAIL_VERIFIED_SUCCESS') {
          lastVerifiedAt.current = Date.now()
          setKickoutMessage(null)
          if (event.data?.user) {
            setUser(event.data.user)
          } else {
            checkAuth()
          }
        }
      }
    } catch {

    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.ACCESS_TOKEN || e.key === 'access_token') {
        if (e.newValue === null) {
          setUser(null)
        } else {
          setStreamVersion((v) => v + 1)
          if (!useAuthStore.getState().isAuthenticated) {
            checkAuth()
          }
        }
      } else if (e.key === STORAGE_KEYS.USER || e.key === 'user') {
        if (e.newValue === null) {
          setUser(null)
        } else if (!useAuthStore.getState().isAuthenticated) {
          checkAuth()
        }
      }
    }

    const handleTokenRefreshed = () => {
      setStreamVersion((v) => v + 1)
    }

    const handleSessionTerminated = (e: Event) => {
      const customEvent = e as CustomEvent<{ message?: string; reason?: string }>
      triggerKickout(customEvent.detail?.message, customEvent.detail?.reason)
    }

    const handleUnauthorized = () => {
      if (useAuthStore.getState().isKickedOut) return
      authService.clearAuthStorage()
      setUser(null)
    }

    window.addEventListener('lingosphere:login_success', handleLoginSuccess)
    window.addEventListener('lingosphere:token_refreshed', handleTokenRefreshed)
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener(
      'lingosphere:session_terminated',
      handleSessionTerminated
    )
    window.addEventListener('lingosphere:unauthorized', handleUnauthorized)

    return () => {
      channel?.close()
      window.removeEventListener('lingosphere:login_success', handleLoginSuccess)
      window.removeEventListener('lingosphere:token_refreshed', handleTokenRefreshed)
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener(
        'lingosphere:session_terminated',
        handleSessionTerminated
      )
      window.removeEventListener('lingosphere:unauthorized', handleUnauthorized)
    }
  }, [checkAuth, setUser])

  useEffect(() => {
    if (!isAuthenticated) return

    const token = authService.getAccessToken()
    if (!token) return

    let eventSource: EventSource | null = null
    try {
      const sseUrl = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.SESSION_STREAM}?token=${encodeURIComponent(token)}`
      eventSource = new EventSource(sseUrl)

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'SESSION_TERMINATED') {
            triggerKickout(data.message, data.reason)
          } else if (data.type === 'VOCABULARY_SAVED_UPDATED') {
            const currentUserId = useAuthStore.getState().user?.user_id
            syncSavedVocabularyCache(
              currentUserId,
              typeof data.saved_count === 'number' ? data.saved_count : undefined,
              {
                action: data.action,
                saved_id: data.saved_id,
                lexical_item_id: data.lexical_item_id,
                meaning_index: data.meaning_index,
                removed_ids: data.removed_ids,
                timestamp: data.timestamp,
                source: 'sse',
              },
            )
          }
        } catch {
          void 0
        }
      }
    } catch {
      void 0
    }

    return () => {
      eventSource?.close()
    }
  }, [isAuthenticated, streamVersion])

  if (isAdmin) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-text-primary">
        <p className="text-sm font-medium">{tUi('Tài khoản Quản trị viên (ADMIN) không được phép truy cập Client Web. Đang chuyển hướng sang Admin Web...')}</p>
      </div>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <AppProvider>
          <AntdWebThemeWrapper currentLanguage={currentLanguage}>
            <TooltipProvider>
              <PersistentLayout>{children}</PersistentLayout>
              <ToastContainer />
              <StreakCelebrationModal
                open={celebration.open}
                streak={celebration.streak}
                isNewRecord={celebration.isNewRecord}
                streakFreezesLeft={celebration.streakFreezesLeft}
                onClose={closeCelebration}
              />

              <Modal
                open={Boolean(kickoutMessage)}
                onClose={() => {
                  authService.clearAuthStorage()
                  setKickoutMessage(null)
                  useAuthStore.getState().clearKickout()
                  if (typeof window !== 'undefined') {
                    window.location.href = '/login'
                  }
                }}
                title={
                  kickoutReason === 'ACCOUNT_BLOCKED'
                    ? currentLanguage === 'vi'
                      ? 'Tài khoản đã bị tạm khóa'
                      : 'Account Suspended'
                    : t('common.sessionTerminatedTitle') || tUi('Tài khoản đã đăng nhập nơi khác')
                }
                size="sm"
                zIndexClassName="z-[100000]"
                footer={
                  <Button
                    className="w-full bg-primary font-semibold text-white shadow-md hover:bg-primary/90 cursor-pointer"
                    onClick={() => {
                      authService.clearAuthStorage()
                      setKickoutMessage(null)
                      useAuthStore.getState().clearKickout()
                      if (typeof window !== 'undefined') {
                        window.location.href = '/login'
                      }
                    }}
                  >
                    {t('common.understandAndReLogin') || tUi('Đã hiểu và đăng nhập lại')}
                  </Button>
                }
              >
                <div className="flex flex-col items-center gap-3 py-2 text-center">
                  <p className="text-sm text-text-secondary">{kickoutMessage}</p>
                </div>
              </Modal>
            </TooltipProvider>
          </AntdWebThemeWrapper>
        </AppProvider>
      </GoogleOAuthProvider>
    </MotionConfig>
  )
}
