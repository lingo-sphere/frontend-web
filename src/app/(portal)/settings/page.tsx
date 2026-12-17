// Trang Cài đặt hệ thống trên Web đồng nhất trải nghiệm, bố cục và hợp đồng dữ liệu với LingoSphere Mobile.
'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import { ExternalLink, User } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAppTheme } from '@/contexts/app.context'
import { userService } from '@/features/user/services/user.service'
import { toast } from '@/store/toast.store'
import { KeepAliveTabPanels } from '@/components/motion/tab.transition'
import { useNavigate } from '@/lib/navigation'
import { getRemainingSubscriptionText } from '@/layouts/header.utils'
import {
  settingsStore,
  useSettings,
} from '@/features/settings/store/settings.store'
import {
  SettingsSidebar,
  type SettingsTab,
} from '@/features/settings/components/settings.sidebar'
import { SettingsSyncPill } from '@/features/settings/components/settings.sync.banner'
import { SettingsSystemTab } from '@/features/settings/components/settings.system.tab'
import { SettingsAccountTab } from '@/features/settings/components/settings.account'
import { SettingsAppearanceTab } from '@/features/settings/components/settings.appearance'
import { SettingsVipTab } from '@/features/settings/components/settings.vip'
import { SettingsContactTab } from '@/features/settings/components/settings.contact'

const UpgradeModal = dynamic(
  () =>
    import('@/features/upgrade/components/upgrade.modal').then(
      (mod) => mod.UpgradeModal,
    ),
  { ssr: false },
)

const subscribeHydration = () => () => {}

export default function SettingsAppPage() {
  const { t, currentLanguage, changeLanguage, isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const navigate = useNavigate()
  const {
    user: authUser,
    setUser: setAuthUser,
    isAuthenticated,
    isLoading,
  } = useAuthStore()
  const { theme, setTheme } = useAppTheme()
  const settingsSnapshot = useSettings()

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

  useEffect(() => {
    if (!authUser?.user_id) return
    const hasData = settingsStore.getSnapshot().data !== null
    void settingsStore.load({ background: hasData })
  }, [authUser?.user_id])

  const [activeTab, setActiveTab] = useState<SettingsTab>('system')
  const [isSavingAccount, setIsSavingAccount] = useState(false)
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

  const handleSaveAccount = async () => {
    if (!authUser?.user_id) return
    setIsSavingAccount(true)
    try {
      await userService.updateProfile({
        full_name: fullName,
        phone_number: phoneNumber,
      })
      setAuthUser({
        ...authUser,
        full_name: fullName,
        phone_number: phoneNumber,
      })
      toast.success(t('settings.saveAccountSuccess'), t('settings.tabAccount'))
    } catch {
      toast.error(t('settings.saveAccountError'), t('settings.tabAccount'))
    } finally {
      setIsSavingAccount(false)
    }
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
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  if (!mounted || (!isAuthenticated && !isLoading)) {
    return null
  }

  return (
    <>
      <main className="min-h-screen w-full space-y-6 bg-background px-4 py-5 text-text-primary sm:px-6 sm:py-7 lg:px-8">
        <header className="flex flex-col justify-between gap-4 border-b border-border/65 pb-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-black tracking-tight text-text-primary sm:text-3xl">
                {t('settings.title')}
              </h1>
              <SettingsSyncPill snapshot={settingsSnapshot} />
            </div>
            <p className="text-xs text-text-secondary sm:text-sm">
              {t('settings.subtitle')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-xl border border-border/85 bg-card px-4 text-xs font-bold text-text-primary shadow-2xs transition hover:border-primary/40 hover:text-primary sm:self-auto cursor-pointer"
          >
            <User size={15} className="text-primary" />
            <span>{t('settings.viewProfile')}</span>
            <ExternalLink size={13} className="text-text-tertiary" />
          </button>
        </header>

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
                  key: 'system',
                  render: () => <SettingsSystemTab />,
                },
                {
                  key: 'account',
                  render: () => (
                    <SettingsAccountTab
                      fullName={fullName}
                      setFullName={setFullName}
                      phoneNumber={phoneNumber}
                      setPhoneNumber={setPhoneNumber}
                      onSaveAccount={handleSaveAccount}
                      isSavingAccount={isSavingAccount}
                      authUser={authUser}
                      isVi={isVi}
                      initials={initials}
                    />
                  ),
                },
                {
                  key: 'appearance',
                  render: () => (
                    <SettingsAppearanceTab
                      theme={theme}
                      onSelectTheme={setTheme}
                      onSelectLanguage={changeLanguage}
                      currentLanguage={currentLanguage}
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
                {
                  key: 'contact',
                  render: () => <SettingsContactTab isVi={isVi} />,
                },
              ]}
            />
          </div>
        </div>
      </main>

      {upgradeModalOpen ? (
        <UpgradeModal
          open={upgradeModalOpen}
          onOpenChange={setUpgradeModalOpen}
        />
      ) : null}
    </>
  )
}
