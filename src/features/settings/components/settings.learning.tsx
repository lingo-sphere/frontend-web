// Tab cài đặt trải nghiệm học tập, phát âm, phiên âm IPA, mục tiêu ngày và độ khó khởi đầu.
'use client'

import {
  Award,
  Check,
  Flame,
  Gauge,
  GraduationCap,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react'
import {
  SettingsSectionCard,
  SettingsToggleRow,
} from '@/features/settings/components/settings.ui'
import type { UserPreferences } from '@/features/user/types/user'

interface SettingsLearningTabProps {
  preferences: UserPreferences
  setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>
  isVi: boolean
}

export function SettingsLearningTab({
  preferences,
  setPreferences,
  isVi,
}: SettingsLearningTabProps) {
  const goalPlans = [
    {
      time: 15,
      title: isVi ? 'Khởi động' : 'Casual',
      tag: isVi ? 'Nhẹ nhàng' : 'Easy',
      bars: 1,
      activeBorder: 'border-sky-400 bg-gradient-to-br from-sky-50/85 via-card to-card ring-2 ring-sky-500/20 dark:from-sky-950/40',
      accentText: 'text-sky-700 dark:text-sky-300',
      barFill: 'bg-sky-500',
    },
    {
      time: 30,
      title: isVi ? 'Tiêu chuẩn' : 'Regular',
      tag: isVi ? 'Khuyên dùng' : 'Recommended',
      bars: 2,
      activeBorder: 'border-indigo-500 bg-gradient-to-br from-indigo-50/90 via-card to-card ring-2 ring-indigo-500/20 dark:from-indigo-950/40',
      accentText: 'text-indigo-700 dark:text-indigo-300',
      barFill: 'bg-indigo-600',
    },
    {
      time: 45,
      title: isVi ? 'Chăm chỉ' : 'Serious',
      tag: isVi ? 'Tích cực' : 'Focused',
      bars: 3,
      activeBorder: 'border-amber-400 bg-gradient-to-br from-amber-50/85 via-card to-card ring-2 ring-amber-500/20 dark:from-amber-950/40',
      accentText: 'text-amber-700 dark:text-amber-300',
      barFill: 'bg-amber-500',
    },
    {
      time: 60,
      title: isVi ? 'Bứt phá' : 'Intense',
      tag: isVi ? 'Siêu tốc' : 'Turbo',
      bars: 4,
      activeBorder: 'border-rose-400 bg-gradient-to-br from-rose-50/85 via-card to-card ring-2 ring-rose-500/20 dark:from-rose-950/40',
      accentText: 'text-rose-700 dark:text-rose-300',
      barFill: 'bg-rose-500',
    },
  ]

  const difficultyOptions = [
    {
      key: 'easy' as const,
      title: isVi ? 'Dễ' : 'Easy',
      subtitle: isVi ? 'Nền tảng' : 'Foundation',
      desc: isVi
        ? 'Từ vựng cốt lõi & cấu trúc ngữ pháp cơ bản'
        : 'Core vocabulary and foundational grammar',
      icon: Sparkles,
      activeCard:
        'border-emerald-400 bg-gradient-to-br from-emerald-50/85 via-card to-card ring-2 ring-emerald-500/20 dark:from-emerald-950/40',
      iconBox:
        'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
      checkBg: 'bg-emerald-600 text-white',
    },
    {
      key: 'medium' as const,
      title: isVi ? 'Trung bình' : 'Medium',
      subtitle: isVi ? 'Cân bằng' : 'Balanced',
      desc: isVi
        ? 'Cân bằng giữa nghe, nói, đọc và ngữ cảnh thực tế'
        : 'Balanced listening, speaking, and reading practice',
      icon: Gauge,
      activeCard:
        'border-indigo-500 bg-gradient-to-br from-indigo-50/85 via-card to-card ring-2 ring-indigo-500/20 dark:from-indigo-950/40',
      iconBox:
        'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
      checkBg: 'bg-indigo-600 text-white',
    },
    {
      key: 'hard' as const,
      title: isVi ? 'Nâng cao' : 'Hard',
      subtitle: isVi ? 'Chuyên sâu' : 'Intensive',
      desc: isVi
        ? 'Tăng tốc độ đọc hiểu và bám sát đề thi TOEIC thực tế'
        : 'Faster reading pace and authentic TOEIC exam rigor',
      icon: Zap,
      activeCard:
        'border-rose-400 bg-gradient-to-br from-rose-50/85 via-card to-card ring-2 ring-rose-500/20 dark:from-rose-950/40',
      iconBox:
        'border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-400',
      checkBg: 'bg-rose-600 text-white',
    },
  ]

  return (
    <div className="space-y-6">
      <SettingsSectionCard
        icon={GraduationCap}
        tone="sky"
        title={isVi ? 'Tùy chọn tương tác bài giảng' : 'Lesson Interaction'}
        description={
          isVi
            ? 'Tùy chỉnh cách phát âm thanh, từ điển và ký hiệu phiên âm trong buổi học'
            : 'Customize pronunciation audio and phonetic hints during sessions'
        }
      >
        <div className="space-y-3">
          <SettingsToggleRow
            icon={Volume2}
            tone="sky"
            title={
              isVi
                ? 'Tự động phát âm thanh khi mở từ mới'
                : 'Auto-play Audio Pronunciation'
            }
            description={
              isVi
                ? 'Tự động đọc mẫu phát âm tiếng Anh chuẩn khi lật thẻ từ vựng hoặc sang câu hỏi mới.'
                : 'Automatically play native pronunciation audio when opening vocabulary cards.'
            }
            checked={preferences.learning.autoPlayAudio}
            onToggle={() =>
              setPreferences((prev) => ({
                ...prev,
                learning: {
                  ...prev.learning,
                  autoPlayAudio: !prev.learning.autoPlayAudio,
                },
              }))
            }
          />

          <SettingsToggleRow
            icon={Sparkles}
            tone="violet"
            title={
              isVi
                ? 'Hiển thị ký hiệu ngữ âm quốc tế (IPA)'
                : 'Show Phonetic IPA Transcriptions'
            }
            badge="/aɪ piː eɪ/"
            description={
              isVi
                ? 'Luôn hiển thị phiên âm chuẩn quốc tế dưới từ vựng để hỗ trợ luyện phát âm chuẩn.'
                : 'Display standard IPA phonetic spellings beneath vocabulary and phrases.'
            }
            checked={preferences.learning.showPhonetic}
            onToggle={() =>
              setPreferences((prev) => ({
                ...prev,
                learning: {
                  ...prev.learning,
                  showPhonetic: !prev.learning.showPhonetic,
                },
              }))
            }
          />
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={Flame}
        tone="amber"
        title={isVi ? 'Mục tiêu học tập hàng ngày' : 'Daily Study Goals'}
        description={
          isVi
            ? 'Hệ thống dựa trên mục tiêu này để theo dõi tiến độ và nhắc nhở duy trì Streak'
            : 'Used to track daily progress and keep your study streak alive'
        }
        rightSlot={
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-700 tabular-nums dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
            <Flame size={13} />
            <span>
              {preferences.learning.dailyGoal}{' '}
              {isVi ? 'phút / ngày' : 'min / day'}
            </span>
          </span>
        }
      >
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {goalPlans.map((plan) => {
            const isSelected = preferences.learning.dailyGoal === plan.time
            return (
              <button
                key={plan.time}
                type="button"
                onClick={() =>
                  setPreferences((prev) => ({
                    ...prev,
                    learning: { ...prev.learning, dailyGoal: plan.time },
                  }))
                }
                className={`group relative flex flex-col items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? `${plan.activeBorder} shadow-sm`
                    : 'border-border/85 bg-surface-subtle/35 hover:-translate-y-0.5 hover:border-border hover:bg-card hover:shadow-xs'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      isSelected
                        ? `bg-card shadow-2xs ${plan.accentText}`
                        : 'bg-surface-subtle text-text-tertiary'
                    }`}
                  >
                    {plan.tag}
                  </span>
                  {isSelected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <div>
                  <div
                    className={`text-2xl font-black tracking-tight tabular-nums ${
                      isSelected ? plan.accentText : 'text-text-primary'
                    }`}
                  >
                    {plan.time}
                    <span className="ml-1 text-xs font-bold text-text-tertiary">
                      {isVi ? 'phút' : 'min'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-sm font-extrabold text-text-primary">
                    {plan.title}
                  </div>
                </div>

                <div className="flex w-full items-center gap-1 pt-0.5">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-1.5 flex-1 rounded-full ${
                        index < plan.bars
                          ? isSelected
                            ? plan.barFill
                            : 'bg-text-tertiary/35'
                          : 'bg-border/65'
                      }`}
                    />
                  ))}
                </div>
              </button>
            )
          })}
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={Award}
        tone="violet"
        title={isVi ? 'Độ khó bài tập khởi đầu' : 'Initial Exercise Difficulty'}
        description={
          isVi
            ? 'Đề xuất bộ câu hỏi phù hợp ngay khi bạn bắt đầu phiên luyện tập mới'
            : 'Sets the default challenge level for new practice sessions'
        }
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {difficultyOptions.map((diff) => {
            const isSelected =
              preferences.learning.defaultExerciseDifficulty === diff.key
            const DiffIcon = diff.icon

            return (
              <button
                key={diff.key}
                type="button"
                onClick={() =>
                  setPreferences((prev) => ({
                    ...prev,
                    learning: {
                      ...prev.learning,
                      defaultExerciseDifficulty: diff.key,
                    },
                  }))
                }
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? `${diff.activeCard} shadow-sm`
                    : 'border-border/85 bg-surface-subtle/35 hover:-translate-y-0.5 hover:border-border hover:bg-card hover:shadow-xs'
                }`}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border ${diff.iconBox}`}
                  >
                    <DiffIcon size={17} />
                  </span>

                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                      isSelected
                        ? `border-transparent ${diff.checkBg}`
                        : 'border-border bg-card'
                    }`}
                  >
                    {isSelected && <Check size={11} strokeWidth={3} />}
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-text-primary">
                      {diff.title}
                    </span>
                    <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-bold text-text-tertiary">
                      {diff.subtitle}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                    {diff.desc}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </SettingsSectionCard>
    </div>
  )
}
