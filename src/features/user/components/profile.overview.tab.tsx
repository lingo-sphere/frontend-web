// Thành phần bọc khu vực đánh giá năng lực đầu vào trong trang hồ sơ cá nhân.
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
    <div className="lg:flex lg:flex-1 lg:min-h-0 lg:flex-col">
      <UserScoreCard
        userScores={userScores}
        onScoresUpdated={(updated) => {
          setUserScores((prev) => ({ ...prev, ...updated }))
        }}
      />
    </div>
  )
}
