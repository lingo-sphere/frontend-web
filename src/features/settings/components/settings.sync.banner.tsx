// Hiển thị huy hiệu trạng thái đồng bộ cài đặt tài khoản và biểu ngữ cảnh báo khi mất kết nối hoặc lỗi lưu.
'use client'

import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { SettingsSnapshot } from '@/features/settings/store/settings.controller'

interface SettingsSyncPillProps {
  snapshot: SettingsSnapshot
}

export function SettingsSyncPill({ snapshot }: SettingsSyncPillProps) {
  const { t } = useTranslation()
  const { status, saving, refreshing } = snapshot

  if (saving || status === 'loading' || refreshing) {
    const label = saving
      ? t('systemSettings.saving')
      : refreshing
        ? t('systemSettings.refreshing')
        : t('systemSettings.loading')
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary">
        <Loader2 size={13} className="animate-spin" />
        <span>{label}</span>
      </span>
    )
  }

  if (status === 'error') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-rose-300/70 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300">
        <AlertCircle size={13} />
        <span>{t('systemSettings.syncError')}</span>
      </span>
    )
  }

  if (status === 'ready') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/70 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300">
        <CheckCircle2 size={13} />
        <span>{t('systemSettings.synced')}</span>
      </span>
    )
  }

  return null
}

interface SettingsErrorAlertProps {
  error: string | null
  onRetry: () => void
}

export function SettingsErrorAlert({
  error,
  onRetry,
}: SettingsErrorAlertProps) {
  const { t } = useTranslation()
  if (!error) return null

  return (
    <div
      role="alert"
      className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-300/80 bg-rose-50/85 p-4 text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/35 dark:text-rose-100 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          size={18}
          className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400"
        />
        <div className="space-y-0.5">
          <p className="text-xs font-bold sm:text-sm">
            {t('systemSettings.saveError')}
          </p>
          <p className="text-xs opacity-80">{error}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-rose-300/80 bg-card px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100/60 dark:border-rose-700/70 dark:text-rose-300 dark:hover:bg-rose-900/40 sm:self-auto cursor-pointer"
      >
        <RefreshCw size={13} />
        <span>{t('systemSettings.retry')}</span>
      </button>
    </div>
  )
}
