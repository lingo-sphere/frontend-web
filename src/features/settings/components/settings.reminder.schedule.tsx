// Bảng cấu hình giờ nhắc, ngày trong tuần và múi giờ IANA cho lịch nhắc học tập từ máy chủ.
'use client'

import { useState } from 'react'
import { Globe2, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  isValidReminderTime,
  normalizeReminderDays,
  REMINDER_DAY_OPTIONS,
  type ReminderDay,
  type SettingsUiState,
} from '@/features/settings/lib/user.settings'

interface SettingsReminderScheduleProps {
  data: SettingsUiState
  disabled: boolean
  onUpdate: (patch: Partial<SettingsUiState>) => void
}

const ENGLISH_DAY_LABELS: Record<ReminderDay, string> = {
  T2: 'Mon',
  T3: 'Tue',
  T4: 'Wed',
  T5: 'Thu',
  T6: 'Fri',
  T7: 'Sat',
  CN: 'Sun',
}

export function SettingsReminderSchedule({
  data,
  disabled,
  onUpdate,
}: SettingsReminderScheduleProps) {
  const { t, i18n } = useTranslation()
  const [timeDraft, setTimeDraft] = useState(data.reminderTime)
  const [invalidTime, setInvalidTime] = useState(false)

  const deviceTimezone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : ''

  const selectedDays = normalizeReminderDays(data.reminderDays)
  const isEnglish = i18n.language.startsWith('en')

  const handleTimeChange = (nextValue: string) => {
    setTimeDraft(nextValue)
    if (isValidReminderTime(nextValue)) {
      setInvalidTime(false)
      if (nextValue !== data.reminderTime) {
        onUpdate({ reminderTime: nextValue })
      }
      return
    }
    setInvalidTime(nextValue.length > 0)
  }

  const handleToggleDay = (day: ReminderDay) => {
    const exists = selectedDays.includes(day)
    if (exists && selectedDays.length === 1) return
    const nextDays = exists
      ? selectedDays.filter((item) => item !== day)
      : REMINDER_DAY_OPTIONS.filter(
          (option) => option === day || selectedDays.includes(option),
        )
    onUpdate({ reminderDays: nextDays })
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border/75 bg-surface-subtle/45 p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <label
          htmlFor="study-reminder-time-input"
          className="text-xs font-bold text-text-secondary"
        >
          {t('systemSettings.reminderTime')}
        </label>
        <input
          id="study-reminder-time-input"
          type="time"
          value={timeDraft}
          disabled={disabled}
          onChange={(event) => handleTimeChange(event.target.value)}
          className={`h-10 rounded-xl border bg-card px-3.5 text-sm font-bold text-text-primary outline-none transition focus:border-primary ${
            invalidTime ? 'border-rose-500' : 'border-border'
          } ${disabled ? 'cursor-not-allowed opacity-55' : ''}`}
        />
      </div>

      {invalidTime ? (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {t('systemSettings.invalidTime')}
        </p>
      ) : null}

      <div className="space-y-2">
        <div className="text-xs font-bold text-text-secondary">
          {t('systemSettings.reminderDays')}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {REMINDER_DAY_OPTIONS.map((day) => {
            const selected = selectedDays.includes(day)
            const label = isEnglish ? ENGLISH_DAY_LABELS[day] : day
            return (
              <button
                key={day}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                aria-label={label}
                onClick={() => handleToggleDay(day)}
                className={`flex h-9 items-center justify-center rounded-xl border text-xs font-bold transition-colors ${
                  disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
                } ${
                  selected
                    ? 'border-primary bg-primary text-white shadow-2xs'
                    : 'border-border bg-card text-text-secondary hover:border-primary/40 hover:text-text-primary'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-2 border-t border-border/60 pt-3 sm:flex-row sm:items-center">
        <div className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
          <Globe2 size={14} className="shrink-0 text-text-tertiary" />
          <span>
            {t('systemSettings.timezone', { zone: data.reminderTimezone })}
          </span>
        </div>

        {deviceTimezone && deviceTimezone !== data.reminderTimezone ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onUpdate({ reminderTimezone: deviceTimezone })}
            className="self-start text-xs font-bold text-primary transition hover:underline disabled:opacity-50 sm:self-auto cursor-pointer"
          >
            {t('systemSettings.useDeviceTimezone', { zone: deviceTimezone })}
          </button>
        ) : null}
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-card/70 px-3 py-2 text-[11.5px] leading-relaxed text-text-tertiary">
        <Info size={14} className="mt-0.5 shrink-0 text-primary" />
        <span>{t('systemSettings.serverSchedule')}</span>
      </div>
    </div>
  )
}
