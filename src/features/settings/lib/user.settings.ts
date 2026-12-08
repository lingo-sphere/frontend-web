// Ánh xạ hợp đồng dữ liệu cài đặt tài khoản Web khớp chặt chẽ với GET/PUT /users/settings và Mobile.
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 45] as const
export const REMINDER_DAY_OPTIONS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

export type ReminderDay = (typeof REMINDER_DAY_OPTIONS)[number]

export interface SettingsUiState {
  dailyGoal: number
  studyReminder: boolean
  soundEffects: boolean
  autoPlayAudio: boolean
  pushEnabled: boolean
  emailEnabled: boolean
  examNotification: boolean
  allNotificationsEnabled: boolean
  reminderTime: string
  reminderDays: string[]
  reminderTimezone: string
}

const LEGACY_ALL_DAY_TOKENS = new Set(['ALL', 'daily', 'everyday'])
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/

export function isValidReminderTime(value: string): boolean {
  return TIME_24H_REGEX.test(value)
}

export function normalizeReminderDays(days: string[]): ReminderDay[] {
  if (days.some((value) => LEGACY_ALL_DAY_TOKENS.has(value))) {
    return [...REMINDER_DAY_OPTIONS]
  }
  const selected = new Set(days)
  const ordered = REMINDER_DAY_OPTIONS.filter((day) => selected.has(day))
  return ordered.length > 0 ? ordered : [...REMINDER_DAY_OPTIONS]
}

export function settingsFromServer(
  server: Record<string, unknown>,
): SettingsUiState {
  if (
    typeof server.study_duration_minutes !== 'number' ||
    !Number.isFinite(server.study_duration_minutes) ||
    server.study_duration_minutes < 5
  ) {
    throw new Error('Invalid study_duration_minutes from server')
  }

  const readBoolean = (key: string): boolean => {
    if (typeof server[key] !== 'boolean') {
      throw new Error(`Invalid boolean setting from server: ${key}`)
    }
    return server[key]
  }

  const rawTime =
    typeof server.reminder_time === 'string' &&
    isValidReminderTime(server.reminder_time)
      ? server.reminder_time
      : '20:00'

  const rawDays = Array.isArray(server.reminder_days)
    ? server.reminder_days.filter((day): day is string => typeof day === 'string')
    : []

  const rawTimezone =
    typeof server.reminder_timezone === 'string' &&
    server.reminder_timezone.trim().length > 0
      ? server.reminder_timezone.trim()
      : 'Asia/Ho_Chi_Minh'

  return {
    dailyGoal: server.study_duration_minutes,
    studyReminder: readBoolean('is_reminder_enabled'),
    soundEffects: readBoolean('sound_effects_enabled'),
    autoPlayAudio: readBoolean('auto_play_audio'),
    pushEnabled: readBoolean('is_push_notification_enabled'),
    emailEnabled: readBoolean('is_email_notification_enabled'),
    examNotification: readBoolean('exam_notification_enabled'),
    allNotificationsEnabled: readBoolean('all_notifications_enabled'),
    reminderTime: rawTime,
    reminderDays:
      rawDays.length > 0 ? normalizeReminderDays(rawDays) : [...REMINDER_DAY_OPTIONS],
    reminderTimezone: rawTimezone,
  }
}

export function settingsToServer(
  patch: Partial<SettingsUiState>,
): Record<string, unknown> {
  const mapping: Partial<Record<keyof SettingsUiState, string>> = {
    dailyGoal: 'study_duration_minutes',
    studyReminder: 'is_reminder_enabled',
    soundEffects: 'sound_effects_enabled',
    autoPlayAudio: 'auto_play_audio',
    emailEnabled: 'is_email_notification_enabled',
    examNotification: 'exam_notification_enabled',
    reminderTime: 'reminder_time',
    reminderDays: 'reminder_days',
    reminderTimezone: 'reminder_timezone',
  }

  return Object.fromEntries(
    Object.entries(patch).flatMap(([key, value]) => {
      const target = mapping[key as keyof SettingsUiState]
      return target && value !== undefined ? [[target, value]] : []
    }),
  )
}
