// Store cài đặt tài khoản dùng chung toàn ứng dụng Web, đồng bộ hai chiều với Backend và Mobile.
'use client'

import { useSyncExternalStore } from 'react'
import { SettingsController } from '@/features/settings/store/settings.controller'
import {
  settingsFromServer,
  settingsToServer,
  type SettingsUiState,
} from '@/features/settings/lib/user.settings'
import { userService } from '@/features/user/services/user.service'
import { notificationService } from '@/features/notifications/services/notification.service'
import { getQueryClient } from '@/config/query.config'

export const settingsStore: SettingsController = new SettingsController({
  load: async () => settingsFromServer(await userService.getMySettings()),
  save: (patch) =>
    userService.updateMySettings({
      ...settingsToServer(patch),
      expected_user_id: settingsStore.getSnapshot().userId,
    }),
  enableMasterNotifications: () =>
    notificationService.updateMyPreferences({
      all_notifications_enabled: true,
    }),
  onSaved: (patch: Partial<SettingsUiState>) => {
    const queryClient = getQueryClient()
    if (patch.dailyGoal !== undefined) {
      void queryClient.invalidateQueries({ queryKey: ['user'] })
      void queryClient.invalidateQueries({ queryKey: ['profile'] })
    }
    if (
      patch.studyReminder !== undefined ||
      patch.reminderTime !== undefined ||
      patch.reminderDays !== undefined ||
      patch.reminderTimezone !== undefined ||
      patch.dailyGoal !== undefined
    ) {
      void queryClient.invalidateQueries({ queryKey: ['courses'] })
    }
    if (
      patch.examNotification !== undefined ||
      patch.allNotificationsEnabled !== undefined
    ) {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    }
  },
})

export function useSettings() {
  return useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.getSnapshot,
    settingsStore.getSnapshot,
  )
}
