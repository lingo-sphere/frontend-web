// Định nghĩa các kiểu dữ liệu và giao diện TypeScript cho người dùng và hồ sơ cá nhân.

export interface User {
  user_id: string
  email: string
  full_name: string
  avatar_url?: string | null
  bio?: string | null
  phone_number?: string | null
  date_of_birth?: string | null
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | string | null
  address?: string
  city?: string
  country?: string

  stats: UserStats

  preferences: UserPreferences

  role: 'student' | 'teacher' | 'admin' | string
  isVerified: boolean
  isActive: boolean
  is_premium?: boolean
  subscription_expires_at?: string | null
  subscription_plan?: string | null

  target_toeic_score?: number | null
  current_estimated_score?: number | null
  placement_test_score?: number | null
  placement_listening_score?: number | null
  placement_reading_score?: number | null
  placement_speaking_score?: number | null
  placement_writing_score?: number | null
  placement_skills_type?: '2SKILLS' | '4SKILLS' | string | null
  placement_2skills_test_score?: number | null
  placement_2skills_listening_score?: number | null
  placement_2skills_reading_score?: number | null
  target_toeic_2skills_score?: number | null
  placement_4skills_test_score?: number | null
  placement_4skills_listening_score?: number | null
  placement_4skills_reading_score?: number | null
  placement_4skills_speaking_score?: number | null
  placement_4skills_writing_score?: number | null
  target_toeic_4skills_score?: number | null
  placement_tested_at?: string | null
  is_score_manually_edited?: boolean

  created_at?: string | null
  updated_at?: string | null
  lastLoginAt?: string
}

export interface UserStats {
  totalExercises: number
  totalListeningExercises: number
  totalVocabularyLearned: number
  totalListeningTime: number 
  totalSpeakingTime: number 
  currentStreak: number 
  longestStreak: number 
  totalXP: number
  level: number
  badges: Badge[]

  averageAccuracy: number 
  totalCorrectAnswers: number
  totalWrongAnswers: number

  totalStudyTime: number 
  weeklyStudyTime: number 
  monthlyStudyTime: number 
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  earnedAt: string
  tier: 'bronze' | 'silver' | 'gold' | 'platinum'
}

export interface NotificationCategorySettings {
  push: boolean
  email: boolean
  inApp: boolean
}

export interface UserPreferences {
  language: string
  theme: 'light' | 'dark' | 'system'
  notifications: {
    allEnabled?: boolean
    marketingEnabled?: boolean
    email: boolean
    push: boolean
    sound: boolean
    sms?: boolean
    dailyReminder?: boolean
    weeklyReport?: boolean
    quietHoursEnabled?: boolean
    quietHoursStart?: string
    quietHoursEnd?: string
    categories?: Record<string, NotificationCategorySettings>
  }
  learning: {
    autoPlayAudio: boolean
    showPhonetic: boolean
    defaultExerciseDifficulty: 'easy' | 'medium' | 'hard'
    dailyGoal: number 
  }
  privacy: {
    showProfile: boolean
    showProgress: boolean
    allowFriendRequests: boolean
  }
}

export interface UserProfile extends Omit<User, 'stats' | 'preferences'> {
  stats: UserStats
  preferences: UserPreferences
  rank?: number
  achievements: Achievement[]
  recentActivity: Activity[]
}

export interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  progress: number
  maxProgress: number
  isCompleted: boolean
  completedAt?: string
}

export interface Activity {
  id: string
  type: 'vocabulary' | 'listening' | 'speaking' | 'exercise' | 'streak' | 'achievement'
  title: string
  description: string
  xpEarned: number
  timestamp: string
  metadata?: Record<string, unknown>
}

export interface EditProfileForm {
  full_name: string
  avatar_url?: string
  bio: string
  phone_number: string
  date_of_birth: string
  gender: 'MALE' | 'FEMALE' | 'OTHER' | ''
  address: string
  city: string
  country: string
}

export interface ChangePasswordForm {
  old_password: string
  new_password: string
  confirm_password?: string
}
