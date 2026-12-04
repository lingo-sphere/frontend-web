// Trang hồ sơ cá nhân và quản lý tiến độ học tập của học viên.
'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { SectionHeading } from '@/features/dashboard/components/section.heading'
import { UserStatsHeader } from '@/features/user/components/user.header'
import { StatCard } from '@/features/user/components/user.stats'
import { EditProfileModal } from '@/features/user/components/user.edit.modal'
import { useProfileData } from '@/features/user/hooks/use.profile.data'
import { ProfileOverviewTab } from '@/features/user/components/profile.overview.tab'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useNavigate } from '@/lib/navigation'

const subscribeHydration = () => () => {}

export default function ProfileAppPage() {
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
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <SectionHeading
        eyebrow="Hồ sơ cá nhân"
        title="Thông tin tài khoản"
        description="Quản lý thông tin cá nhân và theo dõi tiến độ học tập của bạn"
      />

      <section className="overflow-hidden rounded-[28px] border border-border/85 bg-card shadow-sm">
        <div className="relative h-28 overflow-hidden bg-gradient-to-r from-[#1e25b8] via-[#3441DC] to-[#6366f1] sm:h-32">
          <div className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-white/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/4 h-40 w-64 rounded-full bg-sky-300/20 blur-3xl" />
          <div className="pointer-events-none absolute right-1/3 top-4 h-24 w-24 rounded-full bg-violet-300/20 blur-2xl" />
        </div>

        <div className="space-y-6 px-5 pb-6 sm:px-7 sm:pb-7">
          <UserStatsHeader
            user={user}
            onEditClick={() => setIsEditing(true)}
          />

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon="flame"
              label="Chuỗi ngày học"
              value={`${user.stats?.currentStreak || 0} ngày`}
              subtext={
                user.stats?.longestStreak
                  ? `Kỷ lục cao nhất: ${user.stats.longestStreak} ngày`
                  : 'Duy trì học mỗi ngày'
              }
              color="error"
            />
            <StatCard
              icon="target"
              label="Mục tiêu TOEIC"
              value={
                userScores.targetScore
                  ? `${userScores.targetScore}+`
                  : 'Chưa đặt'
              }
              subtext="Mục tiêu đầu ra của bạn"
              color="primary"
            />
            <StatCard
              icon="award"
              label="Điểm khảo sát"
              value={
                userScores.totalScore
                  ? `${userScores.totalScore} PTS`
                  : 'Chưa thi'
              }
              subtext="Kết quả kiểm tra năng lực"
              color="warning"
            />
            <StatCard
              icon="book-open"
              label="Từ đã học"
              value={user.stats?.totalVocabularyLearned || 0}
              subtext="Tích lũy trong kho từ vựng"
              color="success"
            />
          </div>
        </div>
      </section>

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
