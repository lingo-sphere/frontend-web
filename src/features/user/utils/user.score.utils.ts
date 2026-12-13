// Hàm tiện ích phân loại cấp độ và mô tả trình độ học viên theo điểm số TOEIC.

export interface UserScoreLevelInfo {
  name: string
  desc: string
  badgeColor: string
}

export interface UserScoreData {
  totalScore?: number
  listeningScore?: number
  readingScore?: number
  speakingScore?: number
  writingScore?: number
  targetScore?: number
  skillsType?: '2SKILLS' | '4SKILLS' | string
  isManuallyEdited?: boolean
  hasTested?: boolean
  testedAt?: string | null
  placement_test_score?: number
  placement_listening_score?: number
  placement_reading_score?: number
  placement_speaking_score?: number
  placement_writing_score?: number
  placement_skills_type?: '2SKILLS' | '4SKILLS' | string
  placement_2skills_test_score?: number
  placement_2skills_listening_score?: number
  placement_2skills_reading_score?: number
  target_toeic_2skills_score?: number
  placement_4skills_test_score?: number
  placement_4skills_listening_score?: number
  placement_4skills_reading_score?: number
  placement_4skills_speaking_score?: number
  placement_4skills_writing_score?: number
  target_toeic_4skills_score?: number
  target_toeic_4skills_sw_score?: number
  target_toeic_score?: number
  current_estimated_score?: number
  is_score_manually_edited?: boolean
  placement_tested_at?: string
}

export interface LeaderboardEntry {
  user_id?: string
  username?: string
  user_name?: string
  full_name?: string
  avatar_url?: string
  rank?: number
}

export function getUserScoreLevelInfo(
  score: number,
  hasTested: boolean,
  maxScore: number = 990,
  isVi: boolean = true,
): UserScoreLevelInfo {
  const effectiveMax = maxScore > 0 ? Math.min(990, maxScore) : 990
  const normalizedScore = Math.min(effectiveMax, Math.max(0, score))

  if (!hasTested || normalizedScore === 0) {
    return {
      name: isVi ? 'Chưa xác định cấp độ' : 'Level not determined',
      desc: isVi
        ? 'Hãy làm bài kiểm tra đầu vào hoặc tự điền điểm để nhận lộ trình phù hợp.'
        : 'Take a placement test or enter your score to personalize your roadmap.',
      badgeColor:
        'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    }
  }

  if (normalizedScore < 450) {
    return {
      name: isVi ? 'Nền tảng (Beginner)' : 'Beginner Foundation',
      desc: isVi
        ? 'Cần củng cố từ vựng cơ bản, phát âm và ngữ pháp thiết yếu.'
        : 'Focus on essential vocabulary, pronunciation, and core grammar.',
      badgeColor:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    }
  }
  if (normalizedScore < 650) {
    return {
      name: isVi ? 'Trung cấp (Intermediate)' : 'Intermediate',
      desc: isVi
        ? 'Đã nắm vững cấu trúc cơ bản, cần tăng tốc độ làm bài & kỹ thuật bẫy TOEIC.'
        : 'Solid fundamentals; improve pacing and TOEIC trap recognition.',
      badgeColor:
        'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
    }
  }
  if (normalizedScore < 800) {
    return {
      name: isVi ? 'Nâng cao (Upper-Intermediate)' : 'Upper-Intermediate',
      desc: isVi
        ? 'Khả năng giao tiếp và làm bài tốt, hướng tới band điểm cao và kỹ năng nâng cao.'
        : 'Strong proficiency aiming for high-band accuracy and speed.',
      badgeColor:
        'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
    }
  }
  return {
    name: isVi ? 'Cao cấp / Master (Advanced)' : 'Advanced / Master',
    desc: isVi
      ? 'Năng lực xuất sắc, làm quen với đề thi khó và bộ bẫy nâng cao.'
      : 'Excellent command ready for advanced tests and complex traps.',
    badgeColor:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
  }
}
