// Trang cài đặt tài khoản, bảo mật, thông báo và tùy biến trải nghiệm học tập của học viên.
'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  User,
} from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAppTheme } from '@/contexts/app.context'
import { userService } from '@/features/user/services/user.service'
import { toast } from '@/store/toast.store'
import { KeepAliveTabPanels } from '@/components/motion/tab.transition'
import { useNavigate } from '@/lib/navigation'
import { getRemainingSubscriptionText } from '@/layouts/header.utils'
import type { UserPreferences } from '@/features/user/types/user'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import {
  SettingsSidebar,
  type SettingsTab,
} from '@/features/settings/components/settings.sidebar'
import { SettingsAccountTab } from '@/features/settings/components/settings.account'
import { SettingsLearningTab } from '@/features/settings/components/settings.learning'
import { SettingsNotificationsTab } from '@/features/settings/components/settings.notifications'
import { SettingsAppearanceTab } from '@/features/settings/components/settings.appearance'
import { SettingsPrivacyTab } from '@/features/settings/components/settings.privacy'
import { SettingsVipTab } from '@/features/settings/components/settings.vip'

const UpgradeModal = dynamic(
  () =>
    import('@/features/upgrade/components/upgrade.modal').then(
      (mod) => mod.UpgradeModal,
    ),
  { ssr: false },
)

const subscribeHydration = () => () => {}

const defaultPreferences: UserPreferences = {
  language: 'vi',
  theme: 'system',
  notifications: {
    allEnabled: true,
    marketingEnabled: false,
    email: true,
    push: true,
    sound: true,
    sms: false,
    quietHoursEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    categories: {
      streak: { push: true, email: true, inApp: true },
      courses: { push: true, email: false, inApp: true },
      exams: { push: true, email: true, inApp: true },
      vip: { push: true, email: true, inApp: true },
    },
  },
  learning: {
    autoPlayAudio: true,
    showPhonetic: true,
    defaultExerciseDifficulty: 'medium',
    dailyGoal: 30,
  },
  privacy: {
    showProfile: true,
    showProgress: true,
    allowFriendRequests: true,
  },
}

export default function SettingsAppPage() {
  const { currentLanguage, changeLanguage, isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const navigate = useNavigate()
  const {
    user: authUser,
    setUser: setAuthUser,
    isAuthenticated,
    isLoading,
  } = useAuthStore()
  const { setTheme } = useAppTheme()

  const mounted = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )

  useEffect(() => {
    if (mounted && !isLoading && !isAuthenticated) {
      if (useAuthStore.getState().isKickedOut) return
      navigate('/login?returnUrl=/settings')
    }
  }, [mounted, isLoading, isAuthenticated, navigate])

  const [activeTab, setActiveTab] = useState<SettingsTab>('account')
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    return (
      storage.get<UserPreferences>(STORAGE_KEYS.USER_PREFERENCES) ||
      defaultPreferences
    )
  })

  const [isSaving, setIsSaving] = useState(false)
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)

  const currentUserId = authUser?.user_id ?? ''
  const [accountDraft, setAccountDraft] = useState<{
    userId: string
    fullName: string
    phoneNumber: string
  }>({
    userId: currentUserId,
    fullName: authUser?.full_name || '',
    phoneNumber: authUser?.phone_number || '',
  })

  const fullName =
    accountDraft.userId === currentUserId
      ? accountDraft.fullName
      : authUser?.full_name || ''
  const phoneNumber =
    accountDraft.userId === currentUserId
      ? accountDraft.phoneNumber
      : authUser?.phone_number || ''

  const setFullName = (name: string) => {
    setAccountDraft({
      userId: currentUserId,
      fullName: name,
      phoneNumber,
    })
  }

  const setPhoneNumber = (phone: string) => {
    setAccountDraft({
      userId: currentUserId,
      fullName,
      phoneNumber: phone,
    })
  }

  useEffect(() => {
    let isMounted = true
    const loadSettingsFromBackend = async () => {
      try {
        const res = await userService.getMySettings()
        const backendSettings = (
          res && typeof res === 'object' && 'data' in res
            ? (res as Record<string, unknown>).data
            : res
        ) as Record<string, unknown> | undefined
        if (isMounted && backendSettings) {
          setPreferences((prev) => ({
            ...prev,
            theme:
              backendSettings.dark_mode_enabled === true ? 'dark' : prev.theme,
            learning: {
              ...prev.learning,
              dailyGoal:
                typeof backendSettings.study_duration_minutes === 'number'
                  ? backendSettings.study_duration_minutes
                  : prev.learning.dailyGoal,
            },
            notifications: {
              ...prev.notifications,
              allEnabled:
                typeof backendSettings.is_reminder_enabled === 'boolean'
                  ? backendSettings.is_reminder_enabled
                  : prev.notifications.allEnabled,
              email:
                typeof backendSettings.is_email_notification_enabled ===
                'boolean'
                  ? backendSettings.is_email_notification_enabled
                  : prev.notifications.email,
              push:
                typeof backendSettings.is_push_notification_enabled ===
                'boolean'
                  ? backendSettings.is_push_notification_enabled
                  : prev.notifications.push,
              sound:
                typeof backendSettings.sound_effects_enabled === 'boolean'
                  ? backendSettings.sound_effects_enabled
                  : prev.notifications.sound,
              quietHoursStart:
                typeof backendSettings.reminder_time === 'string'
                  ? backendSettings.reminder_time
                  : prev.notifications.quietHoursStart,
            },
          }))
        }
      } catch {
        return
      }
    }
    void loadSettingsFromBackend()
    return () => {
      isMounted = false
    }
  }, [])

  const handleSavePreferences = async () => {
    setIsSaving(true)
    try {
      storage.set(STORAGE_KEYS.USER_PREFERENCES, preferences)

      await userService.updateMySettings({
        is_reminder_enabled: preferences.notifications.allEnabled,
        is_push_notification_enabled: preferences.notifications.push,
        is_email_notification_enabled: preferences.notifications.email,
        sound_effects_enabled: preferences.notifications.sound,
        dark_mode_enabled: preferences.theme === 'dark',
        study_duration_minutes: preferences.learning.dailyGoal,
        reminder_time: preferences.notifications.quietHoursStart || '22:00',
      })

      if (authUser?.user_id) {
        await userService.updateProfile({
          full_name: fullName,
          phone_number: phoneNumber,
          learning_goal_minutes_per_day: preferences.learning.dailyGoal,
        })
        setAuthUser({
          ...authUser,
          full_name: fullName,
          phone_number: phoneNumber,
        })
      }

      toast.success(
        isVi
          ? 'Đã lưu mọi thay đổi cài đặt lên máy chủ thành công!'
          : 'Settings updated on server successfully!',
        isVi ? 'Cài đặt hệ thống' : 'System Settings',
      )
    } catch {
      toast.error(
        isVi
          ? 'Không thể lưu cài đặt. Vui lòng thử lại!'
          : 'Failed to save settings. Please try again!',
        isVi ? 'Lỗi' : 'Error',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetDefaults = () => {
    setPreferences(defaultPreferences)
    storage.set(STORAGE_KEYS.USER_PREFERENCES, defaultPreferences)
    toast.info(
      isVi
        ? 'Đã khôi phục cài đặt về mặc định của hệ thống.'
        : 'Restored system default settings.',
      isVi ? 'Khôi phục' : 'Reset',
    )
  }

  const handleSelectTheme = (newTheme: 'light' | 'dark' | 'system') => {
    setPreferences((prev) => ({ ...prev, theme: newTheme }))
    if (newTheme === 'system') {
      const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)',
      ).matches
      setTheme(prefersDark ? 'dark' : 'light')
    } else {
      setTheme(newTheme)
    }
  }

  const handleSelectLanguage = (lang: 'vi' | 'en') => {
    setPreferences((prev) => ({ ...prev, language: lang }))
    changeLanguage(lang)
  }

  const isPremium = Boolean(
    authUser?.is_premium || authUser?.subscription_expires_at,
  )
  const remainingSubText = isPremium
    ? getRemainingSubscriptionText(
        authUser?.subscription_expires_at,
        authUser?.subscription_plan,
        isVi,
      )
    : ''

  const initials = (authUser?.full_name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  if (!mounted || (!isAuthenticated && !isLoading)) {
    return null
  }

  return (
    <>
      <main className="min-h-screen w-full space-y-6 bg-background px-4 py-5 text-text-primary sm:px-6 sm:py-7 lg:px-8">
        <section className="relative overflow-hidden rounded-[28px] border border-border/85 bg-card shadow-sm">
          <div className="h-1 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#0ea5e9]" />

          <div className="relative flex flex-col justify-between gap-4 bg-gradient-to-r from-indigo-50/75 via-card to-sky-50/55 px-5 py-5 sm:flex-row sm:items-center sm:px-7 sm:py-6 dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25">
            <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-indigo-400/15 blur-3xl" />

            <div className="relative flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] via-[#4f46e5] to-[#6366f1] text-white shadow-md shadow-indigo-600/20">
                <SlidersHorizontal size={22} />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
                  {isVi ? 'Trung tâm cài đặt' : 'Control Center'}
                </p>
                <h1 className="text-xl font-black tracking-tight text-text-primary sm:text-2xl">
                  {isVi ? 'Cài đặt hệ thống' : 'Account & App Settings'}
                </h1>
                <p className="text-xs text-text-secondary sm:text-[13px]">
                  {isVi
                    ? 'Tùy chỉnh thông tin tài khoản, bảo mật, thông báo và trải nghiệm học tập của bạn.'
                    : 'Personalize your account credentials, security, notifications, and study experience.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="relative inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-xl border border-border/90 bg-card px-4 text-xs font-extrabold text-text-primary shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300 sm:self-auto cursor-pointer"
            >
              <User size={15} className="text-indigo-600 dark:text-indigo-400" />
              <span>{isVi ? 'Xem trang hồ sơ' : 'View Profile'}</span>
              <ExternalLink size={13} className="text-text-tertiary" />
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <SettingsSidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            isVi={isVi}
            isPremium={isPremium}
          />

          <div className="space-y-6 lg:col-span-8 xl:col-span-9">
            <KeepAliveTabPanels
              activeKey={activeTab}
              panels={[
                {
                  key: 'account',
                  render: () => (
                    <SettingsAccountTab
                      fullName={fullName}
                      setFullName={setFullName}
                      phoneNumber={phoneNumber}
                      setPhoneNumber={setPhoneNumber}
                      authUser={authUser}
                      isVi={isVi}
                      initials={initials}
                    />
                  ),
                },
                {
                  key: 'learning',
                  render: () => (
                    <SettingsLearningTab
                      preferences={preferences}
                      setPreferences={setPreferences}
                      isVi={isVi}
                    />
                  ),
                },
                {
                  key: 'notifications',
                  render: () => (
                    <SettingsNotificationsTab
                      preferences={preferences}
                      setPreferences={setPreferences}
                      isVi={isVi}
                    />
                  ),
                },
                {
                  key: 'appearance',
                  render: () => (
                    <SettingsAppearanceTab
                      preferences={preferences}
                      onSelectTheme={handleSelectTheme}
                      onSelectLanguage={handleSelectLanguage}
                      currentLanguage={currentLanguage}
                      isVi={isVi}
                    />
                  ),
                },
                {
                  key: 'privacy',
                  render: () => (
                    <SettingsPrivacyTab
                      preferences={preferences}
                      setPreferences={setPreferences}
                      isVi={isVi}
                    />
                  ),
                },
                {
                  key: 'vip',
                  render: () => (
                    <SettingsVipTab
                      isPremium={isPremium}
                      remainingSubText={remainingSubText}
                      onOpenUpgrade={() => setUpgradeModalOpen(true)}
                      isVi={isVi}
                    />
                  ),
                },
              ]}
            />

            <div className="flex flex-col-reverse items-center justify-between gap-3 rounded-2xl border border-border/85 bg-card/95 p-4 shadow-sm backdrop-blur-md sm:flex-row sm:px-5">
              <div className="flex w-full flex-col items-center gap-2 sm:w-auto sm:flex-row sm:gap-3">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border/85 bg-surface-subtle/50 px-3.5 text-xs font-bold text-text-secondary transition hover:border-border hover:bg-surface-subtle hover:text-text-primary sm:w-auto cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>
                    {isVi ? 'Khôi phục mặc định' : 'Reset to Default'}
                  </span>
                </button>

                <span className="hidden items-center gap-1.5 text-[11.5px] font-medium text-text-tertiary md:inline-flex">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  <span>
                    {isVi
                      ? 'Đồng bộ trực tiếp lên tài khoản'
                      : 'Synced directly to your account'}
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleSavePreferences}
                disabled={isSaving}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-6 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 disabled:opacity-60 sm:w-auto sm:text-sm cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{isVi ? 'Đang lưu cài đặt...' : 'Saving...'}</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>{isVi ? 'Lưu mọi thay đổi' : 'Save Changes'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>

      {upgradeModalOpen && (
        <UpgradeModal
          open={upgradeModalOpen}
          onOpenChange={setUpgradeModalOpen}
        />
      )}
    </>
  )
}
