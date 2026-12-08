// Khu vực chọn mục tiêu học tập hằng ngày đồng bộ theo tài khoản, giữ chính xác cả giá trị tùy chỉnh.
'use client'

import { Clock } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { DAILY_GOAL_OPTIONS } from '@/features/settings/lib/user.settings'
import { SettingsSectionCard } from '@/features/settings/components/settings.ui'

interface SettingsGoalSectionProps {
  dailyGoal: number
  disabled: boolean
  onSelectGoal: (minutes: number) => void
}

export function SettingsGoalSection({
  dailyGoal,
  disabled,
  onSelectGoal,
}: SettingsGoalSectionProps) {
  const { t } = useTranslation()

  const presetValues: number[] = [...DAILY_GOAL_OPTIONS]
  const isCustomGoal = !presetValues.includes(dailyGoal)
  const goalOptions = isCustomGoal
    ? [...presetValues, dailyGoal].sort((a, b) => a - b)
    : presetValues

  return (
    <SettingsSectionCard
      icon={Clock}
      tone="indigo"
      title={t('settings.dailyGoalSection')}
      description={t('systemSettings.goalDescription')}
      rightSlot={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-xs font-extrabold text-primary">
          {t('systemSettings.dailyTarget', { count: dailyGoal })}
        </span>
      }
    >
      <div
        role="radiogroup"
        aria-label={t('settings.dailyGoalSection')}
        className="grid grid-cols-2 gap-2 rounded-2xl border border-border/75 bg-surface-subtle/60 p-1.5 sm:grid-cols-4"
        style={
          goalOptions.length > 4
            ? { gridTemplateColumns: `repeat(${goalOptions.length}, minmax(0, 1fr))` }
            : undefined
        }
      >
        {goalOptions.map((minutes) => {
          const selected = dailyGoal === minutes
          const customOption = !presetValues.includes(minutes)
          return (
            <button
              key={minutes}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onSelectGoal(minutes)}
              className={`relative flex min-h-11 flex-col items-center justify-center rounded-xl px-3 py-2 text-xs font-extrabold transition-colors sm:text-sm ${
                disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
              } ${
                selected
                  ? 'text-white'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {selected ? (
                <motion.span
                  layoutId="web-settings-daily-goal-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                />
              ) : null}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <span>{t('systemSettings.minutes', { count: minutes })}</span>
                {customOption ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      selected
                        ? 'bg-white/20 text-white'
                        : 'bg-primary-soft text-primary'
                    }`}
                  >
                    {t('systemSettings.customTargetBadge')}
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
      </div>
    </SettingsSectionCard>
  )
}
