// Tab Cài đặt hệ thống đồng nhất hoàn toàn với Mobile gồm mục tiêu học, thông báo, âm thanh và phiên bản.
'use client'

import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Info,
  Mail,
  Megaphone,
  Music2,
  Play,
  Volume2,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import {
  settingsStore,
  useSettings,
} from '@/features/settings/store/settings.store'
import {
  SettingsSectionCard,
  SettingsToggleRow,
} from '@/features/settings/components/settings.ui'
import { SettingsErrorAlert } from '@/features/settings/components/settings.sync.banner'
import { SettingsGoalSection } from '@/features/settings/components/settings.goal.section'
import { SettingsReminderSchedule } from '@/features/settings/components/settings.reminder.schedule'
import { previewLearningSoundEffect } from '@/lib/learning.sound.effects'
import { getWebAppVersion } from '@/lib/app.version'
import { toast } from '@/store/toast.store'

function SettingsSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-36 animate-pulse rounded-3xl border border-border/70 bg-card/80 p-6"
        >
          <div className="h-4 w-44 rounded-lg bg-surface-subtle" />
          <div className="mt-4 h-11 w-full rounded-2xl bg-surface-subtle/80" />
        </div>
      ))}
    </div>
  )
}

export function SettingsSystemTab() {
  const { t } = useTranslation()
  const { data, status, saving, error } = useSettings()
  const appVersion = getWebAppVersion()
  const disabled = status !== 'ready'
  const currentYear = new Date().getFullYear()

  const handleEnableMaster = async () => {
    const ok = await settingsStore.enableMasterNotifications()
    if (ok) {
      toast.success(t('systemSettings.masterEnabledToast'), t('settings.title'))
    }
  }

  return (
    <div className="space-y-5">
      <SettingsErrorAlert
        error={error}
        onRetry={() => void settingsStore.load()}
      />

      {!data && !error ? <SettingsSkeleton /> : null}

      {data ? (
        <>
          <SettingsGoalSection
            dailyGoal={data.dailyGoal}
            disabled={disabled}
            onSelectGoal={(dailyGoal) => settingsStore.update({ dailyGoal })}
          />

          <SettingsSectionCard
            icon={Bell}
            tone="amber"
            title={t('settings.notificationSection')}
            description={t('systemSettings.accountSync')}
            noPadding
          >
            {!data.allNotificationsEnabled ? (
              <div className="flex flex-col justify-between gap-3 border-b border-amber-300/60 bg-amber-50/70 px-5 py-3.5 text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-100 sm:flex-row sm:items-center sm:px-6">
                <div className="flex items-start gap-2.5 text-xs leading-relaxed">
                  <AlertTriangle
                    size={16}
                    className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                  />
                  <span>{t('systemSettings.masterDisabled')}</span>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleEnableMaster()}
                  className="shrink-0 self-start rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-700 disabled:opacity-55 sm:self-auto cursor-pointer"
                >
                  {t('systemSettings.enableMasterNotifications')}
                </button>
              </div>
            ) : null}

            <SettingsToggleRow
              icon={CalendarClock}
              tone="amber"
              title={t('settings.dailyReminderTitle')}
              description={t('settings.dailyReminderDesc')}
              checked={data.studyReminder}
              disabled={disabled}
              onToggle={() =>
                settingsStore.update({ studyReminder: !data.studyReminder })
              }
            >
              <AnimatePresence initial={false}>
                {data.studyReminder ? (
                  <motion.div
                    key="reminder-schedule-panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <SettingsReminderSchedule
                      key={`${data.reminderTime}:${data.reminderTimezone}`}
                      data={data}
                      disabled={disabled}
                      onUpdate={settingsStore.update}
                    />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </SettingsToggleRow>

            <SettingsToggleRow
              icon={Mail}
              tone="sky"
              title={t('systemSettings.emailTitle')}
              description={t('systemSettings.emailDescription')}
              checked={data.emailEnabled}
              disabled={disabled}
              onToggle={() =>
                settingsStore.update({ emailEnabled: !data.emailEnabled })
              }
            />

            <SettingsToggleRow
              icon={Megaphone}
              tone="violet"
              title={t('settings.examReminderTitle')}
              description={t('systemSettings.examDescription')}
              checked={data.examNotification}
              disabled={disabled}
              onToggle={() =>
                settingsStore.update({
                  examNotification: !data.examNotification,
                })
              }
            />
          </SettingsSectionCard>

          <SettingsSectionCard
            icon={Volume2}
            tone="sky"
            title={t('settings.audioSection')}
            noPadding
          >
            <SettingsToggleRow
              icon={Volume2}
              tone="sky"
              title={t('settings.autoPlayAudioTitle')}
              description={`${t('settings.autoPlayAudioDesc')}. ${t('systemSettings.autoPlayBrowserNote')}`}
              checked={data.autoPlayAudio}
              disabled={disabled}
              onToggle={() =>
                settingsStore.update({ autoPlayAudio: !data.autoPlayAudio })
              }
            />

            <SettingsToggleRow
              icon={Music2}
              tone="emerald"
              title={t('settings.soundEffectsTitle')}
              description={t('systemSettings.effectsDescription')}
              checked={data.soundEffects}
              disabled={disabled}
              onToggle={() =>
                settingsStore.update({ soundEffects: !data.soundEffects })
              }
              actionSlot={
                data.soundEffects ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => previewLearningSoundEffect('correct')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle/70 px-3 py-1 text-[11px] font-bold text-text-secondary transition hover:border-primary/40 hover:text-primary disabled:opacity-50 cursor-pointer"
                  >
                    <Play size={11} />
                    <span>{t('systemSettings.testSoundEffect')}</span>
                  </button>
                ) : null
              }
            />
          </SettingsSectionCard>
        </>
      ) : null}

      <SettingsSectionCard
        icon={Info}
        tone="indigo"
        title={t('systemSettings.application')}
        description={t('systemSettings.applicationDesc')}
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-text-primary">
                {appVersion.name}
              </span>
              <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-bold text-text-secondary">
                {t('systemSettings.version', {
                  version: appVersion.version ?? t('systemSettings.unknown'),
                })}
              </span>
            </div>
            <p className="text-xs text-text-secondary">
              {t('systemSettings.webAutoUpdateNote')}
            </p>
          </div>
          <p className="text-xs font-medium text-text-tertiary">
            {t('systemSettings.copyright', { year: currentYear })}
          </p>
        </div>
      </SettingsSectionCard>
    </div>
  )
}
