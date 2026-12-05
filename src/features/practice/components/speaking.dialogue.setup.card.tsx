// Màn hình chuẩn bị hội thoại tương tác (Role-play) hiển thị bối cảnh, vai diễn, mục tiêu và mức độ hỗ trợ.
'use client'

import {
  Play,
  Check,
  Mic,
  UserRound,
  Bot,
  Target,
  MessageSquareText,
  BookOpenCheck,
  Sparkles,
  Zap,
  Clock,
  MessagesSquare,
  type LucideIcon,
} from 'lucide-react'
import { PracticeRecordKey } from '@/features/practice/components/practice.keyboard'
import type {
  SpeakingExercise,
  DifficultyLevel,
  DialogueScenario,
} from '@/features/practice/types/speaking'

export interface SpeakingDialogueSetupCardProps {
  exercise: SpeakingExercise
  scenario: DialogueScenario | null | undefined
  selectedDifficulty: DifficultyLevel
  isVietnamese: boolean
  isBusy: boolean
  onSelectDifficulty: (level: DifficultyLevel) => void
  onStart: () => void
}

interface DifficultyOptionConfig {
  id: DifficultyLevel
  titleVi: string
  titleEn: string
  subtitleVi: string
  subtitleEn: string
  descriptionVi: string
  descriptionEn: string
  tagVi: string
  tagEn: string
  icon: LucideIcon
  strip: string
  activeCard: string
  iconIdle: string
  iconActive: string
  tagIdle: string
  tagActive: string
  checkBg: string
}

const DIFFICULTY_OPTIONS: readonly DifficultyOptionConfig[] = [
  {
    id: 'EASY',
    titleVi: 'Dễ',
    titleEn: 'Easy',
    subtitleVi: 'Nhìn câu mẫu & Đọc theo',
    subtitleEn: 'Assisted Read-Along',
    descriptionVi:
      'Hiện đầy đủ câu tiếng Anh + dịch nghĩa. Thích hợp luyện phát âm và ngữ điệu.',
    descriptionEn:
      'Shows full English script + translation. Ideal for pronunciation and intonation.',
    tagVi: 'Có câu mẫu',
    tagEn: 'Full script',
    icon: BookOpenCheck,
    strip: 'bg-emerald-500',
    activeCard:
      'border-emerald-400/85 bg-emerald-50/55 ring-2 ring-emerald-500/15 shadow-sm dark:border-emerald-500/60 dark:bg-emerald-950/30',
    iconIdle:
      'border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
    iconActive: 'border border-emerald-600 bg-emerald-600 text-white shadow-xs',
    tagIdle:
      'border border-emerald-200/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
    tagActive: 'bg-emerald-600 text-white',
    checkBg: 'bg-emerald-600 text-white',
  },
  {
    id: 'MEDIUM',
    titleVi: 'Trung bình',
    titleEn: 'Medium',
    subtitleVi: 'Gợi ý từ khóa & Mẫu câu',
    subtitleEn: 'Guided Speaking',
    descriptionVi:
      'Ẩn câu mẫu, chỉ hiện nhiệm vụ và cụm từ gợi ý để bạn tự dựng câu tự nhiên.',
    descriptionEn:
      'Hides full script and provides turn goals plus phrase hints for guided responses.',
    tagVi: 'Khuyên dùng',
    tagEn: 'Recommended',
    icon: Sparkles,
    strip: 'bg-amber-500',
    activeCard:
      'border-amber-400/85 bg-amber-50/55 ring-2 ring-amber-500/15 shadow-sm dark:border-amber-500/60 dark:bg-amber-950/30',
    iconIdle:
      'border border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
    iconActive: 'border border-amber-500 bg-amber-500 text-white shadow-xs',
    tagIdle:
      'border border-amber-200/60 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
    tagActive: 'bg-amber-500 text-white',
    checkBg: 'bg-amber-500 text-white',
  },
  {
    id: 'HARD',
    titleVi: 'Khó',
    titleEn: 'Hard',
    subtitleVi: 'Tự thoại 100% (Phản xạ)',
    subtitleEn: 'Independent Role-play',
    descriptionVi:
      'Ẩn toàn bộ câu mẫu & từ vựng. Tự nghe AI Bot và phản xạ đối thoại như thực tế.',
    descriptionEn:
      'Zero scaffolding. Listen to the AI Bot and respond freely in real time.',
    tagVi: 'Phản xạ thực chiến',
    tagEn: 'Real fluency',
    icon: Zap,
    strip: 'bg-rose-500',
    activeCard:
      'border-rose-400/85 bg-rose-50/55 ring-2 ring-rose-500/15 shadow-sm dark:border-rose-500/60 dark:bg-rose-950/30',
    iconIdle:
      'border border-rose-200/70 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-400',
    iconActive: 'border border-rose-600 bg-rose-600 text-white shadow-xs',
    tagIdle:
      'border border-rose-200/60 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300',
    tagActive: 'bg-rose-600 text-white',
    checkBg: 'bg-rose-600 text-white',
  },
]

export function SpeakingDialogueSetupCard({
  exercise,
  scenario,
  selectedDifficulty,
  isVietnamese,
  isBusy,
  onSelectDifficulty,
  onStart,
}: SpeakingDialogueSetupCardProps) {
  const userTurnsCount = scenario?.turns
    ? scenario.turns.filter((turn) => turn.speaker === 'USER').length
    : 0
  const goals = scenario?.overall_goals_vi || []

  return (
    <div className="overflow-hidden rounded-[24px] border border-border/90 bg-card shadow-sm">
      <div className="relative overflow-hidden bg-gradient-to-r from-[#232DC4] via-[#3441DC] to-[#4F46E5] px-6 py-5 text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-36 w-56 rounded-full bg-sky-300/15 blur-2xl" />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                <Mic className="h-3 w-3" aria-hidden="true" />
                <span>{isVietnamese ? 'Hội thoại tương tác' : 'Interactive Dialogue'}</span>
              </span>
              {exercise.cefr_level && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/12 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  CEFR {exercise.cefr_level}
                </span>
              )}
              {userTurnsCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/95">
                  <MessagesSquare className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {userTurnsCount} {isVietnamese ? 'lượt nói của bạn' : 'speaking turns'}
                  </span>
                </span>
              )}
              {typeof exercise.estimated_minutes === 'number' && exercise.estimated_minutes > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/95">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>
                    ~{exercise.estimated_minutes} {isVietnamese ? 'phút' : 'min'}
                  </span>
                </span>
              )}
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-snug">
                {exercise.title}
              </h1>
              {exercise.title_vi && (
                <p className="mt-0.5 text-xs sm:text-sm font-medium text-white/85">
                  {exercise.title_vi}
                </p>
              )}
            </div>
          </div>

          <div className="hidden lg:flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/14 ring-1 ring-white/25 backdrop-blur-xs shadow-inner">
            <Mic className="h-7 w-7 text-white" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12 lg:items-stretch">
        <section
          aria-label={isVietnamese ? 'Đề bài và hướng dẫn' : 'Task and instructions'}
          className="lg:col-span-6 flex flex-col gap-4"
        >
          <div className="relative overflow-hidden rounded-2xl border border-border/90 bg-surface-subtle/45 p-4 sm:p-5 pl-5 space-y-4">
            <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl bg-indigo-500" />

            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                  {isVietnamese ? 'Tình huống giao tiếp' : 'Scenario Setting'}
                </h2>
              </div>
              <p className="text-sm leading-relaxed font-medium text-text-primary">
                {scenario?.setting_vi || scenario?.setting || exercise.description}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 p-3 dark:border-sky-500/25 dark:bg-sky-950/25">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-sky-700/80 dark:text-sky-300">
                    {isVietnamese ? 'Bạn thủ vai' : 'You play'}
                  </p>
                  <p className="truncate text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    {scenario?.user_role || 'Customer'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-3 dark:border-indigo-500/25 dark:bg-indigo-950/25">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700/80 dark:text-indigo-300">
                    {isVietnamese ? 'AI Bot thủ vai' : 'AI Partner'}
                  </p>
                  <p className="truncate text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    {scenario?.ai_role || 'Assistant'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {goals.length > 0 && (
            <div className="flex-1 rounded-2xl border border-border/90 bg-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Target className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                    {isVietnamese ? 'Mục tiêu giao tiếp của bạn' : 'Your Communication Goals'}
                  </h3>
                </div>
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-secondary">
                  {goals.length} {isVietnamese ? 'nhiệm vụ' : 'goals'}
                </span>
              </div>

              <ol className="space-y-2">
                {goals.map((goal, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-surface-subtle/40 px-3 py-2.5 text-xs sm:text-[13px] font-medium text-text-primary"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600/12 text-[10px] font-black text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{goal}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        <section
          aria-label={isVietnamese ? 'Chuẩn bị hội thoại' : 'Conversation preparation'}
          className="lg:col-span-6 flex min-w-0 flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                {isVietnamese
                  ? 'Chọn mức độ hỗ trợ luyện tập'
                  : 'Choose Practice Scaffolding Level'}
              </label>
              <span className="text-[11px] font-medium text-text-tertiary">
                {isVietnamese ? '3 cấp độ phản xạ' : '3 scaffolding tiers'}
              </span>
            </div>

            <div className="space-y-2.5">
              {DIFFICULTY_OPTIONS.map((option) => {
                const isSelected = selectedDifficulty === option.id
                const OptionIcon = option.icon
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectDifficulty(option.id)}
                    className={`group relative flex w-full items-start gap-3.5 overflow-hidden rounded-2xl border p-3.5 pl-4.5 text-left transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? option.activeCard
                        : 'border-border/90 bg-card hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xs dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`absolute left-0 top-0 bottom-0 rounded-l-2xl transition-all ${option.strip} ${
                        isSelected ? 'w-1.5' : 'w-1 opacity-75'
                      }`}
                    />

                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all ${
                        isSelected ? option.iconActive : option.iconIdle
                      }`}
                    >
                      <OptionIcon className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-text-primary">
                            {isVietnamese ? option.titleVi : option.titleEn}
                          </span>
                          <span className="text-xs font-semibold text-text-secondary">
                            · {isVietnamese ? option.subtitleVi : option.subtitleEn}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isSelected ? option.tagActive : option.tagIdle
                            }`}
                          >
                            {isVietnamese ? option.tagVi : option.tagEn}
                          </span>
                          {isSelected && (
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-full ${option.checkBg}`}
                            >
                              <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-text-secondary">
                        {isVietnamese ? option.descriptionVi : option.descriptionEn}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              data-practice-action="record"
              onClick={onStart}
              disabled={isBusy}
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#232DC4] via-indigo-600 to-blue-600 px-6 text-sm sm:text-[15px] font-extrabold text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-indigo-600 hover:to-blue-500 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <Play size={17} fill="currentColor" />
              <span>
                {isVietnamese ? 'Bắt đầu cuộc hội thoại' : 'Start Conversation'}
              </span>
              <PracticeRecordKey />
            </button>

            <p className="text-center text-[11px] font-medium text-text-tertiary">
              {isVietnamese
                ? 'Hãy bật micro trước khi bắt đầu để trò chuyện trực tiếp cùng AI Bot.'
                : 'Enable your microphone to speak directly with the AI partner.'}
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
