// Component tiêu đề trang, bộ lọc thời gian và hành động ưu tiên cá nhân hóa trên trang chủ.
'use client'

import { ArrowRight, BookOpen, Compass, Flame, Layers, Target } from 'lucide-react'
import { AppSelect } from '@/components/select'
import { useLanguage } from '@/hooks/use.language'
import type { User } from '@/types/api.types'
import type { AdaptiveRecommendationAction } from '@/features/progress/services/progress.service'
import { tUi } from '@/i18n/ui.text'

interface GogoWelcomeHeroProps {
  user?: User | null
  targetScore?: number
  currentStreak?: number
  baselineScore?: number
  dueVocabCount?: number
  weakVocabCount?: number
  recommendedActions?: AdaptiveRecommendationAction[]
  selectedPeriod?: string
  onPeriodChange?: (period: string) => void
  onPractice?: () => void
  onVocab?: () => void
  onNavigate?: (path: string) => void
}

const SKILL_LABEL_VI: Record<string, string> = {
  get grammar() { return tUi('Ngữ pháp') },
  get reading() { return tUi('Đọc hiểu') },
  get listening() { return tUi('Nghe hiểu') },
  get writing() { return tUi('Kỹ năng Viết') },
  get speaking() { return tUi('Kỹ năng Nói') },
  get pronunciation() { return tUi('Phát âm IPA') },
  get vocabulary() { return tUi('Từ vựng') },
}

export function GogoWelcomeHero({
  user,
  targetScore = 0,
  currentStreak = 0,
  baselineScore = 0,
  dueVocabCount = 0,
  weakVocabCount = 0,
  recommendedActions = [],
  selectedPeriod = 'today',
  onPeriodChange,
  onPractice,
  onNavigate,
}: GogoWelcomeHeroProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const go = (path: string) => {
    if (onNavigate) onNavigate(path)
    else if (path === '/toeic' && onPractice) onPractice()
  }

  const nextSteps: Array<{
    key: string
    badge: string
    title: string
    subtitle: string
    href: string
    icon: typeof Target
  }> = []

  if (dueVocabCount > 0) {
    nextSteps.push({
      key: 'due-srs',
      badge: isVi ? 'SRS Từ vựng' : 'Vocab SRS',
      title: isVi ? `Ôn ${dueVocabCount} từ đến hạn` : `Review ${dueVocabCount} due words`,
      subtitle: isVi
        ? 'Giữ độ bền trí nhớ theo đường cong quên hôm nay'
        : 'Keep retention strong before memory decays',
      href: '/vocabulary/learn/due-srs',
      icon: Layers,
    })
  }

  for (const action of recommendedActions) {
    if (nextSteps.length >= 3) break
    const skillLabel = isVi
      ? SKILL_LABEL_VI[action.skill] || action.skill.toUpperCase()
      : action.skill.toUpperCase()
    nextSteps.push({
      key: action.id,
      badge: skillLabel,
      title: action.topic_name,
      subtitle: action.is_rubric
        ? isVi
          ? `Điểm hiện tại ${action.accuracy}/100 · Luyện trọng tâm`
          : `Current ${action.accuracy}/100 · Focused drill`
        : isVi
          ? `Đúng ${action.accuracy}% (${action.total_attempts} lượt) · Ôn điểm yếu`
          : `${action.accuracy}% acc (${action.total_attempts} tries) · Drill weakness`,
      href: action.action_url || '/practice',
      icon: Target,
    })
  }

  if (nextSteps.length < 3 && weakVocabCount > 0) {
    nextSteps.push({
      key: 'weak-vocab',
      badge: isVi ? 'Từ hay sai' : 'Weak Words',
      title: isVi ? `Cứu ${weakVocabCount} từ vựng hay sai` : `Rescue ${weakVocabCount} weak words`,
      subtitle: isVi
        ? 'Ôn lại đúng các từ bạn từng trả lời sai gần đây'
        : 'Drill the exact words you missed recently',
      href: '/vocabulary/learn/wrong-words',
      icon: BookOpen,
    })
  }

  const firstName = user?.full_name?.trim().split(/\s+/).slice(-1)[0]

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1
            id="learner-analytics-dashboard"
            className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl"
          >
            {isVi ? 'Bảng Phân Tích Năng Lực Học Tập' : 'Learning Competency Analytics'}
          </h1>
          {(firstName || currentStreak > 0 || targetScore > 0) && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
              {firstName && (
                <span>
                  {isVi ? `Chào ${firstName}` : `Welcome back, ${firstName}`}
                </span>
              )}
              {currentStreak > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                  <Flame className="h-3.5 w-3.5" />
                  {isVi ? `Chuỗi ${currentStreak} ngày` : `${currentStreak}-day streak`}
                </span>
              )}
              {targetScore > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-text-secondary">
                  <Target className="h-3.5 w-3.5 text-primary" />
                  {isVi ? `Mục tiêu TOEIC ${targetScore}` : `TOEIC Target ${targetScore}`}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <AppSelect
            value={selectedPeriod}
            onChange={(val) => onPeriodChange?.(val)}
            options={[
              { value: 'today', label: isVi ? 'Hôm nay' : 'Today' },
              { value: '7d', label: isVi ? 'Tuần này (7 ngày)' : 'This week (7 days)' },
              { value: '30d', label: isVi ? 'Tháng này (30 ngày)' : 'This month (30 days)' },
              { value: '90d', label: isVi ? '90 ngày qua' : 'Last 90 days' },
              { value: 'all', label: isVi ? 'Toàn thời gian' : 'All time' },
            ]}
            size="sm"
            ariaLabel={isVi ? 'Chọn khoảng thời gian phân tích' : 'Select analysis period'}
            triggerClassName="rounded-2xl border-border bg-surface px-3.5 py-1.5 shadow-2xs font-semibold"
          />
        </div>
      </div>

      {baselineScore <= 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-surface p-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Compass className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-text-primary">
                {isVi
                  ? 'Làm bài Đánh giá năng lực đầu vào để cá nhân hóa lộ trình'
                  : 'Take a Placement Test to personalize your roadmap'}
              </p>
              <p className="text-xs text-text-secondary">
                {isVi
                  ? 'Hệ thống sẽ tự xác định trình độ CEFR, điểm TOEIC hiện tại và đề xuất bài luyện sát năng lực nhất.'
                  : 'We will calibrate your CEFR level, current TOEIC estimate, and recommended drills.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => go('/toeic')}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover transition-colors cursor-pointer"
          >
            <span>{isVi ? 'Thi đánh giá ngay' : 'Start Placement'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {nextSteps.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-text-secondary">
              {isVi ? 'Hành động ưu tiên hôm nay cho bạn' : 'Recommended Next Steps Today'}
            </span>
            <button
              type="button"
              onClick={() => go('/practice/mistakes')}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              {isVi ? 'Sổ tay lỗi sai →' : 'Mistake Vault →'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {nextSteps.map((step) => {
              const StepIcon = step.icon
              return (
                <button
                  key={step.key}
                  type="button"
                  onClick={() => go(step.href)}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-surface-subtle/40 p-3 text-left transition-colors hover:border-primary/40 hover:bg-surface-subtle cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <StepIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wide text-primary">
                        {step.badge}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-text-primary truncate group-hover:text-primary transition-colors">
                      {step.title}
                    </p>
                    <p className="text-[11px] text-text-secondary line-clamp-1">
                      {step.subtitle}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-text-tertiary group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
