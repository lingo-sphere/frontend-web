// Trang hồ sơ cá nhân và quản lý tiến độ học tập của học viên.
'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/card'
import { SectionHeading } from '@/features/dashboard/components/section.heading'
import { UserStatsHeader } from '@/features/user/components/user.header'
import { StatCard } from '@/features/user/components/user.stats'
import { EditProfileModal } from '@/features/user/components/user.edit.modal'
import { useProfileData } from '@/features/user/hooks/use.profile.data'
import { ProfileOverviewTab } from '@/features/user/components/profile.overview.tab'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useNavigate } from '@/lib/navigation'

export default function ProfileAppPage() {
  const navigate = useNavigate()
  const { isAuthenticated, isLoading } = useAuthStore()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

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
    <main className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <SectionHeading
        eyebrow="Hồ sơ cá nhân"
        title="Thông tin tài khoản"
        description="Quản lý thông tin cá nhân và xem tiến độ học tập của bạn"
      />

      <Card className="dashboard-card mb-6">
        <CardContent className="p-6">
          <UserStatsHeader user={user} onEditClick={() => setIsEditing(true)} />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              icon="flame"
              label="Chuỗi ngày học"
              value={`${user.stats?.currentStreak || 0} ngày`}
              color="error"
            />
            <StatCard
              icon="target"
              label="Mục tiêu TOEIC"
              value={userScores.targetScore ? `${userScores.targetScore}+` : 'Chưa đặt'}
              color="primary"
            />
            <StatCard
              icon="award"
              label="Điểm khảo sát"
              value={userScores.totalScore ? `${userScores.totalScore} PTS` : 'Chưa thi'}
              color="warning"
            />
            <StatCard
              icon="book-open"
              label="Từ đã học"
              value={user.stats?.totalVocabularyLearned || 0}
              color="success"
            />
          </div>
        </CardContent>
      </Card>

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
