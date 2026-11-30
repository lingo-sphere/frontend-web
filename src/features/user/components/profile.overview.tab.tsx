// Thành phần hiển thị nội dung tab Tổng quan trong hồ sơ học viên bao gồm điểm số đánh giá.
'use client'

import type { User } from '@/features/user/types/user'
import { UserScoreCard } from '@/features/user/components/user.score.card'
import type { UserScoreData } from '@/features/user/utils/user.score.utils'

interface ProfileOverviewTabProps {
  user: User
  userScores: UserScoreData
  setUserScores: React.Dispatch<React.SetStateAction<UserScoreData>>
}

export function ProfileOverviewTab({
  userScores,
  setUserScores,
}: ProfileOverviewTabProps) {
  return (
    <div className="space-y-6">
      <UserScoreCard
        userScores={userScores}
        onScoresUpdated={(updated) => {
          setUserScores((prev) => ({ ...prev, ...updated }))
        }}
      />
    </div>
  )
}
