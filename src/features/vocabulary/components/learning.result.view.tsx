'use client'

// Component hiển thị kết quả luyện tập từ vựng gọn gàng, trực quan trên Web
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ChevronRight,
  RotateCcw,
  Home,
  Sparkles,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react'
import { Button } from '@/components/button'
import { useNavigate } from '@/lib/navigation'
import { speakWord } from '@/features/practice/lib/audio.utils'
import type { LearningResult, VocabularyItem } from '@/features/vocabulary/types/vocabulary.learn'
import { Analytics } from '@/lib/posthog'

interface LearningResultViewProps {
  result: LearningResult
  onRetry: () => void
  onBackToHome: () => void
  onAction: (message: string) => void
  onReviewWeakWords?: () => void
}

export function LearningResultView({
  result,
  onRetry,
  onBackToHome,
  onAction,
  onReviewWeakWords,
}: LearningResultViewProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const navigate = useNavigate()

  const { totalWords, correctAnswers, accuracy, skillBreakdown, weakWords } = result
  const safeTotalWords = Math.max(0, totalWords || 0)
  const safeFirstTry = Math.min(
    result.totalItems ?? safeTotalWords,
    Math.max(0, result.firstTryCorrectCount ?? correctAnswers ?? 0),
  )
  const safeAccuracy = Math.min(100, Math.max(0, Math.round(accuracy || 0)))
  const isPassed = safeAccuracy >= 80

  useEffect(() => {
    Analytics.vocabSessionCompleted({
      cardsReviewed: safeTotalWords,
      accuracyRate: safeAccuracy,
    })
  }, [safeTotalWords, safeAccuracy])

  const accuracyColor =
    safeAccuracy >= 80
      ? 'text-emerald-600 dark:text-emerald-400'
      : safeAccuracy >= 60
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400'

  const accuracyBox =
    safeAccuracy >= 80
      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/25'
      : safeAccuracy >= 60
      ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/25'
      : 'border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/25'

  const headline =
    safeAccuracy >= 90
      ? isVietnamese
        ? 'Xuất sắc!'
        : 'Outstanding!'
      : safeAccuracy >= 80
      ? isVietnamese
        ? 'Làm rất tốt!'
        : 'Great Job!'
      : safeAccuracy >= 60
      ? isVietnamese
        ? 'Khá tốt!'
        : 'Good Progress!'
      : isVietnamese
      ? 'Cần ôn thêm'
      : 'Keep Practicing'

  const testedSkills = [
    {
      key: 'meaning',
      label: isVietnamese ? 'Nghĩa từ' : 'Meaning',
      value: skillBreakdown?.meaning,
    },
    {
      key: 'spelling',
      label: isVietnamese ? 'Chính tả' : 'Spelling',
      value: skillBreakdown?.spelling,
    },
    {
      key: 'listening',
      label: isVietnamese ? 'Nghe chép' : 'Listening',
      value: skillBreakdown?.listening,
    },
    {
      key: 'context',
      label: isVietnamese ? 'Ngữ cảnh' : 'Context',
      value: skillBreakdown?.context,
    },
  ].filter(
    (item): item is { key: string; label: string; value: number } =>
      typeof item.value === 'number' && !Number.isNaN(item.value),
  )

  const handleReviewWeakWords = () => {
    if (onReviewWeakWords) {
      onReviewWeakWords()
    } else {
      navigate('/vocabulary/learn/wrong-words')
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 px-4 py-6 sm:px-6">
      {/* Quay lại */}
      <button
        onClick={onBackToHome}
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-text-secondary hover:text-text-primary transition cursor-pointer"
      >
        <ArrowLeft size={16} />
        {isVietnamese ? 'Về kho từ vựng' : 'Back to Vocabulary'}
      </button>

      {/* 1. Card tổng quan gọn gàng */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-4 sm:gap-5">
          <div
            className={`flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 flex-col items-center justify-center rounded-2xl border ${accuracyBox}`}
          >
            <span className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${accuracyColor}`}>
              {accuracy === null ? '—' : `${safeAccuracy}%`}
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
              {isVietnamese ? 'Chính xác' : 'Accuracy'}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-bold text-text-primary">{headline}</h1>
            <p className="mt-1 text-xs sm:text-sm text-text-secondary">
              {weakWords.length === 0
                ? isVietnamese
                  ? `Bạn đã hoàn thành trọn vẹn ${safeTotalWords} từ trong phiên này.`
                  : `You mastered all ${safeTotalWords} words in this session.`
                : isVietnamese
                ? `Có ${weakWords.length} từ cần xem lại để ghi nhớ chắc chắn hơn.`
                : `${weakWords.length} words need another look to stick.`}
            </p>
          </div>
        </div>

        {/* 3 chỉ số chính */}
        <div className="grid grid-cols-3 gap-3 border-t border-border/70 pt-4">
          <div className="rounded-xl bg-surface-subtle/70 border border-border/60 px-3 py-2.5 text-center">
            <div className="text-lg font-extrabold text-text-primary">{safeTotalWords}</div>
            <div className="text-[11px] font-medium text-text-secondary">
              {isVietnamese ? 'Đã luyện' : 'Reviewed'}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 text-center">
            <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
              {safeFirstTry}
            </div>
            <div className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-400/80">
              {isVietnamese ? 'Thuộc ngay' : 'First try'}
            </div>
          </div>
          <div
            className={`rounded-xl border px-3 py-2.5 text-center ${
              weakWords.length > 0
                ? 'bg-rose-500/10 border-rose-500/20'
                : 'bg-primary/10 border-primary/20'
            }`}
          >
            <div
              className={`text-lg font-extrabold ${
                weakWords.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-primary'
              }`}
            >
              {weakWords.length}
            </div>
            <div
              className={`text-[11px] font-medium ${
                weakWords.length > 0
                  ? 'text-rose-600/80 dark:text-rose-400/80'
                  : 'text-primary/80'
              }`}
            >
              {isVietnamese ? 'Cần ôn' : 'To review'}
            </div>
          </div>
        </div>

        {/* Chỉ hiển thị kỹ năng thực sự có làm trong phiên */}
        {testedSkills.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 border-t border-border/70 pt-4">
            {testedSkills.map((skill) => {
              const pct = Math.min(100, Math.max(0, Math.round(skill.value)))
              return (
                <div key={skill.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-text-secondary">{skill.label}</span>
                    <span className="font-bold text-text-primary">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* 2. Danh sách từ cần ôn lại (hoặc thông báo nhớ 100%) */}
      {weakWords.length > 0 ? (
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-500" />
            <h2 className="text-sm sm:text-base font-bold text-text-primary">
              {isVietnamese ? 'Từ cần ôn lại' : 'Words to Review'} ({weakWords.length})
            </h2>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {weakWords.map((word: VocabularyItem) => (
              <div
                key={word.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface-subtle/40 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-text-primary truncate">{word.word}</div>
                  {word.meaningVi && (
                    <div className="text-xs text-text-secondary truncate mt-0.5">{word.meaningVi}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (word.word) speakWord(word.word)
                    onAction(
                      `${isVietnamese ? 'Phát âm:' : 'Audio:'} ${word.word}${
                        word.meaningVi ? ` - ${word.meaningVi}` : ''
                      }`,
                    )
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition cursor-pointer"
                  title={isVietnamese ? 'Nghe phát âm' : 'Listen pronunciation'}
                >
                  <Volume2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="flex items-center gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3.5">
          <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
          <p className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 flex-1">
            {isPassed
              ? isVietnamese
                ? 'Nhớ trọn vẹn 100% — không có từ nào cần ôn lại!'
                : '100% mastered — no weak words to review!'
              : isVietnamese
              ? 'Hoàn thành phiên học từ vựng.'
              : 'Vocabulary session completed.'}
          </p>
          <Sparkles size={16} className="text-emerald-500 shrink-0" />
        </section>
      )}

      {/* 3. Hàng nút hành động gọn gàng */}
      <section className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <Button variant="outline" onClick={onBackToHome} className="flex items-center gap-1.5 cursor-pointer">
          <Home size={15} />
          {isVietnamese ? 'Về Từ vựng' : 'Vocabulary'}
        </Button>
        <Button variant="outline" onClick={onRetry} className="flex items-center gap-1.5 cursor-pointer">
          <RotateCcw size={15} />
          {isVietnamese ? 'Luyện lại' : 'Try Again'}
        </Button>
        {weakWords.length > 0 && (
          <Button
            onClick={handleReviewWeakWords}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white shadow-sm cursor-pointer"
          >
            {isVietnamese ? `Ôn ${weakWords.length} từ yếu` : `Review ${weakWords.length} Words`}
            <ChevronRight size={15} />
          </Button>
        )}
      </section>
    </main>
  )
}
