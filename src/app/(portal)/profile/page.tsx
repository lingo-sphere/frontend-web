// Trang hồ sơ cá nhân bố cục Bento hiện đại vừa vặn màn hình desktop và quản lý tiến độ học tập.
'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { UserStatsHeader } from '@/features/user/components/user.header'
import { StatCard } from '@/features/user/components/user.stats'
import { EditProfileModal } from '@/features/user/components/user.edit.modal'
import { useProfileData } from '@/features/user/hooks/use.profile.data'
import { ProfileOverviewTab } from '@/features/user/components/profile.overview.tab'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useNavigate } from '@/lib/navigation'
import { useLanguage } from '@/hooks/use.language'

const subscribeHydration = () => () => {}

export default function ProfileAppPage() {
  const { isVietnamese: isVi } = useLanguage()
  const navigate = useNavigate()
  const { isAuthenticated, isLoading } = useAuthStore()
  const mounted = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )

  useEffect(() => {
    if (mounted && !isLoading && !isAuthenticated) {
      if (useAuthStore.getState().isKickedOut) return
      navigate('/login?returnUrl=/profile')
    }
  }, [mounted, isLoading, isAuthenticated, navigate])

  const {
    user,
    isEditing,
    setIsEditing,
    userScores,
    setUserScores,
    handleSaveProfile,
  } = useProfileData()

  if (!mounted || (!isAuthenticated && !isLoading)) {
    return null
  }

  return (
    <main className="flex w-full flex-col gap-3 px-4 py-3 sm:px-6 lg:h-[calc(100dvh-74px)] lg:max-h-[calc(100dvh-74px)] lg:overflow-hidden lg:px-8 lg:py-3.5">
      <div className="shrink-0">
        <UserStatsHeader
          user={user}
          onEditClick={() => setIsEditing(true)}
        />
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon="flame"
          label={isVi ? 'Chuỗi ngày học' : 'Study Streak'}
          value={`${user.stats?.currentStreak || 0} ${isVi ? 'ngày' : 'days'}`}
          subtext={
            user.stats?.longestStreak
              ? isVi
                ? `Kỷ lục cao nhất: ${user.stats.longestStreak} ngày`
                : `Best streak: ${user.stats.longestStreak} days`
              : isVi
                ? 'Duy trì học mỗi ngày'
                : 'Study every day'
          }
          color="error"
        />
        <StatCard
          icon="target"
          label={isVi ? 'Mục tiêu TOEIC' : 'TOEIC Target'}
          value={
            userScores.targetScore
              ? `${userScores.targetScore}+`
              : isVi
                ? 'Chưa đặt'
                : 'Not set'
          }
          subtext={isVi ? 'Mục tiêu đầu ra của bạn' : 'Your target score'}
          color="primary"
        />
        <StatCard
          icon="award"
          label={isVi ? 'Điểm khảo sát' : 'Placement Score'}
          value={
            userScores.totalScore
              ? `${userScores.totalScore} PTS`
              : isVi
                ? 'Chưa thi'
                : 'Not taken'
          }
          subtext={
            isVi ? 'Kết quả kiểm tra năng lực' : 'Placement test result'
          }
          color="warning"
        />
        <StatCard
          icon="book-open"
          label={isVi ? 'Từ đã học' : 'Words Learned'}
          value={user.stats?.totalVocabularyLearned || 0}
          subtext={
            isVi
              ? 'Tích lũy trong kho từ vựng'
              : 'Saved in your vocabulary bank'
          }
          color="success"
        />
      </div>

      <ProfileOverviewTab
        user={user}
        userScores={userScores}
        setUserScores={setUserScores}
      />

      {isEditing && (
        <EditProfileModal
          user={user}
          onClose={() => setIsEditing(false)}
          onSave={handleSaveProfile}
        />
      )}
    </main>
  )
}
