// Hook đồng bộ vòng đời cài đặt tài khoản Web theo trạng thái đăng nhập, tab hoạt động và kết nối mạng.
'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { settingsStore } from '@/features/settings/store/settings.store'

export function useSettingsSync(): void {
  const userId = useAuthStore((state) => state.user?.user_id ?? null)

  useEffect(() => {
    settingsStore.setAccount(userId)
    if (userId) {
      void settingsStore.load()
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void settingsStore.load({ background: true })
      } else {
        settingsStore.flushPending()
      }
    }

    const handleOnline = () => {
      void settingsStore.load({ background: true })
    }

    const handlePageHide = () => {
      settingsStore.flushPending()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('online', handleOnline)
    window.addEventListener('pagehide', handlePageHide)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [userId])
}
