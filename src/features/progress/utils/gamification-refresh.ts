import type { QueryClient } from '@tanstack/react-query'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { notificationKeys } from '@/features/notifications/keys/notification.keys'

/**
 * Làm mới cache Gamification (Streak, XP) và thông báo ngay lập tức và sau độ trễ ngắn
 * để đồng bộ sau khi Outbox/RabbitMQ xử lý xong sự kiện hoàn thành bài học.
 */
export function refreshGamificationAfterActivity(queryClient: QueryClient, delayMs = 2000) {
  void queryClient.invalidateQueries({ queryKey: progressKeys.gamification() })
  void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
  void queryClient.invalidateQueries({ queryKey: ['users', 'leaderboard'] })
  if (delayMs > 0) {
    setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey: progressKeys.gamification() })
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['users', 'leaderboard'] })
    }, delayMs)
  }
}
