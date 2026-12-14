// Thanh tiến độ phân tầng 1 chiều chuẩn ETS TOEIC, thẻ giới thiệu phần thi và modal xác nhận chuyển phần.
'use client'

import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Headphones,
  Lock,
  Mic,
  PenTool,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/button'
import { ViewportOverlay } from '@/components/viewport.overlay'
import { Card, CardContent } from '@/components/card'
import {
  countAnsweredInStage,
  type ToeicExamStage,
  type ToeicExamStageKey,
} from '@/features/toeic/helpers/toeic.exam.stages'
import type { ToeicQuestion } from '@/features/toeic/types/toeic'

export interface ToeicExamStepperProps {
  stages: ToeicExamStage[]
  activeStageIndex: number
  questions: ToeicQuestion[]
  answers: Record<number, string>
  showStageIntro: boolean
  isVietnamese: boolean
  onRequestAdvanceStage: () => void
  onRequestSubmitExam: () => void
}

export interface ToeicStageIntroCardProps {
  stage: ToeicExamStage
  stageIndex: number
  totalStages: number
  previousStageLabel?: string
  isVietnamese: boolean
  onStartStage: () => void
}

export interface ToeicStageAdvanceModalProps {
  isOpen: boolean
  currentStage: ToeicExamStage
  nextStage: ToeicExamStage
  answeredInStage: number
  stageTotal: number
  isVietnamese: boolean
  onCancel: () => void
  onConfirmAdvance: () => void
}

function getStageVisuals(key: ToeicExamStageKey) {
  switch (key) {
    case 'LISTENING':
      return {
        Icon: Headphones,
        badgeBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
        pillBg: 'bg-indigo-600 text-white',
        highlightVi: 'Cho phép phát lại audio · Khóa 1 chiều sau khi chuyển phần',
        highlightEn: 'Audio replay enabled · Locks one-way after advancing',
      }
    case 'READING':
      return {
        Icon: BookOpen,
        badgeBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
        pillBg: 'bg-blue-600 text-white',
        highlightVi: 'Di chuyển tự do trong phần Đọc · Khóa 1 chiều sau khi chuyển phần',
        highlightEn: 'Free navigation within Reading · Locks one-way after advancing',
      }
    case 'SPEAKING':
      return {
        Icon: Mic,
        badgeBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
        pillBg: 'bg-amber-600 text-white',
        highlightVi: 'Đếm ngược chuẩn bị & trả lời · Cho phép nghe lại và thu âm lại',
        highlightEn: 'Prep & response countdown timers · Replay and re-record supported',
      }
    case 'WRITING':
      return {
        Icon: PenTool,
        badgeBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
        pillBg: 'bg-purple-600 text-white',
        highlightVi: 'Đồng bộ tự động & chấm AI chi tiết · Phần cuối trước khi nộp bài',
        highlightEn: 'Auto-synced & AI evaluated · Final stage before submission',
      }
  }
}

export function ToeicExamStepper({
  stages,
  activeStageIndex,
  questions,
  answers,
  showStageIntro,
  isVietnamese,
  onRequestAdvanceStage,
  onRequestSubmitExam,
}: ToeicExamStepperProps) {
  if (stages.length === 0) return null

  const activeStage = stages[activeStageIndex] ?? stages[0]
  const nextStage = stages[activeStageIndex + 1]
  const isFinalStage = activeStageIndex >= stages.length - 1

  const activeStageLabel = isVietnamese ? activeStage.labelVi : activeStage.labelEn
  const nextStageLabel = nextStage ? (isVietnamese ? nextStage.labelVi : nextStage.labelEn) : ''

  return (
    <div className="border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <nav
          aria-label={isVietnamese ? 'Tiến trình các phần thi TOEIC' : 'TOEIC exam stages'}
          className="flex items-center gap-1.5 overflow-x-auto py-0.5"
        >
          {stages.map((stage, idx) => {
            const isCompleted = idx < activeStageIndex
            const isActive = idx === activeStageIndex
            const label = isVietnamese ? stage.labelVi : stage.labelEn
            const answeredInStage = countAnsweredInStage(stage, questions, answers)
            const stageTotal = stage.questionIndices.length

            return (
              <div key={stage.key} className="flex items-center gap-1.5 shrink-0">
                {idx > 0 && (
                  <ChevronRight
                    size={14}
                    className={
                      isCompleted || isActive
                        ? 'text-text-secondary shrink-0'
                        : 'text-text-tertiary/60 shrink-0'
                    }
                  />
                )}

                {isCompleted ? (
                  <div
                    aria-disabled="true"
                    title={
                      isVietnamese
                        ? 'Đã khóa — không thể quay lại'
                        : 'Locked — cannot go back'
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 cursor-not-allowed select-none"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span>
                      {stage.order}. {label}
                    </span>
                    <Lock size={11} className="opacity-70" />
                  </div>
                ) : isActive ? (
                  <div
                    aria-current="step"
                    className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary shadow-2xs ring-1 ring-primary/15 select-none"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-extrabold text-white">
                      {stage.order}
                    </span>
                    <span>{label}</span>
                    <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-primary">
                      {answeredInStage}/{stageTotal}
                    </span>
                  </div>
                ) : (
                  <div
                    aria-disabled="true"
                    title={
                      isVietnamese
                        ? 'Hoàn thành phần hiện tại để mở khóa'
                        : 'Complete the current stage to unlock'
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-text-tertiary opacity-80 cursor-not-allowed select-none"
                  >
                    <Lock size={11} />
                    <span>
                      {stage.order}. {label}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {stages.length > 1 && !showStageIntro && (
          <div className="shrink-0">
            {!isFinalStage && nextStage ? (
              <Button
                type="button"
                size="sm"
                onClick={onRequestAdvanceStage}
                className="gap-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <span>
                  {isVietnamese
                    ? `Hoàn thành ${activeStageLabel} & sang ${nextStageLabel}`
                    : `Finish ${activeStageLabel} & Next: ${nextStageLabel}`}
                </span>
                <ArrowRight size={14} />
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={onRequestSubmitExam}
                className="gap-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Send size={13} />
                <span>{isVietnamese ? 'Nộp bài thi' : 'Submit Exam'}</span>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function ToeicStageIntroCard({
  stage,
  stageIndex,
  totalStages,
  previousStageLabel,
  isVietnamese,
  onStartStage,
}: ToeicStageIntroCardProps) {
  const { Icon, badgeBg, pillBg, highlightVi, highlightEn } = getStageVisuals(stage.key)
  const stageLabel = isVietnamese ? stage.labelVi : stage.labelEn
  const subtitle = isVietnamese ? stage.subtitleVi : stage.subtitleEn
  const tips = isVietnamese ? stage.tipsVi : stage.tipsEn
  const highlight = isVietnamese ? highlightVi : highlightEn

  return (
    <div className="mx-auto my-6 sm:my-10 w-full max-w-2xl px-4">
      <Card className="dashboard-card overflow-hidden border border-border shadow-lg">
        <CardContent className="p-6 sm:p-8 space-y-6">
          {previousStageLabel && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white shrink-0">
                <Check size={11} strokeWidth={3} />
              </span>
              <span>
                {isVietnamese
                  ? `Đã hoàn thành và khóa phần ${previousStageLabel}.`
                  : `${previousStageLabel} section completed and locked.`}
              </span>
            </div>
          )}

          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${badgeBg}`}
            >
              <Icon size={26} />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${pillBg}`}
                >
                  {isVietnamese
                    ? `Phần ${stageIndex + 1} / ${totalStages}`
                    : `Stage ${stageIndex + 1} of ${totalStages}`}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary">
                  <Lock size={11} />
                  {isVietnamese ? 'Khóa 1 chiều chuẩn ETS' : 'ETS One-Way Flow'}
                </span>
              </div>

              <h2 className="text-xl font-extrabold text-text-primary">
                {isVietnamese ? `Phần ${stageLabel}` : `${stageLabel} Section`}
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary">{subtitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-3">
            <div className="rounded-2xl border border-border bg-surface-subtle px-4 py-3">
              <span className="block text-[11px] text-text-tertiary">
                {isVietnamese ? 'Số lượng câu hỏi' : 'Questions in stage'}
              </span>
              <span className="text-base font-extrabold tabular-nums text-text-primary">
                {stage.questionIndices.length} {isVietnamese ? 'câu' : 'items'}
              </span>
            </div>

            <div className="rounded-2xl border border-border bg-surface-subtle px-4 py-3 flex flex-col justify-center">
              <span className="block text-[11px] text-text-tertiary">
                {isVietnamese ? 'Quy chế phần thi' : 'Stage format'}
              </span>
              <span className="text-xs font-semibold text-text-primary leading-relaxed">
                {highlight}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface-subtle/60 p-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              {isVietnamese ? 'Hướng dẫn làm bài' : 'Real-exam instructions'}
            </h3>
            <ul className="space-y-2">
              {tips.map((tip, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs sm:text-[13px] text-text-secondary leading-relaxed"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {isVietnamese
                ? 'Đồng hồ tổng của bài thi vẫn đang chạy theo thời gian thực. Nhấn nút bên dưới ngay khi bạn sẵn sàng vào phần thi này.'
                : 'The real-exam master timer remains active. Click below as soon as you are ready to enter this stage.'}
            </span>
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="button"
              onClick={onStartStage}
              className="h-11 px-6 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm gap-2 shadow-md shadow-primary/20 cursor-pointer"
            >
              <span>
                {isVietnamese ? `Bắt đầu phần ${stageLabel}` : `Start ${stageLabel} Section`}
              </span>
              <ArrowRight size={16} />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function ToeicStageAdvanceModal({
  isOpen,
  currentStage,
  nextStage,
  answeredInStage,
  stageTotal,
  isVietnamese,
  onCancel,
  onConfirmAdvance,
}: ToeicStageAdvanceModalProps) {
  if (!isOpen) return null

  const currentLabel = isVietnamese ? currentStage.labelVi : currentStage.labelEn
  const nextLabel = isVietnamese ? nextStage.labelVi : nextStage.labelEn
  const unansweredInStage = Math.max(0, stageTotal - answeredInStage)

  return (
    <ViewportOverlay
      role="dialog"
      aria-modal="true"
      aria-labelledby="toeic-stage-advance-title"
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl bg-surface border border-border shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
            <Lock size={22} />
          </div>
          <div>
            <h3 id="toeic-stage-advance-title" className="text-base font-extrabold text-text-primary">
              {isVietnamese
                ? `Chuyển sang phần ${nextLabel}?`
                : `Advance to ${nextLabel}?`}
            </h3>
            <p className="text-xs text-text-secondary">
              {isVietnamese
                ? `Hoàn thành và khóa phần ${currentLabel}`
                : `Complete and lock the ${currentLabel} section`}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-subtle/80 border border-border space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {isVietnamese ? `Tổng số câu phần ${currentLabel}:` : `Total in ${currentLabel}:`}
            </span>
            <span className="font-bold tabular-nums text-text-primary">
              {stageTotal} {isVietnamese ? 'câu' : 'items'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {isVietnamese ? 'Đã trả lời:' : 'Answered:'}
            </span>
            <span className="font-bold tabular-nums text-primary">
              {answeredInStage} {isVietnamese ? 'câu' : 'items'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {isVietnamese ? 'Chưa trả lời:' : 'Unanswered:'}
            </span>
            <span
              className={`font-bold tabular-nums ${
                unansweredInStage > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {unansweredInStage} {isVietnamese ? 'câu' : 'items'}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 text-[11.5px] text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 p-3.5 rounded-xl leading-relaxed">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold">
              {isVietnamese
                ? `Sau khi chuyển sang phần ${nextLabel}, bạn sẽ không thể quay lại sửa phần ${currentLabel}.`
                : `Once you move to ${nextLabel}, you will not be able to return and edit ${currentLabel}.`}
            </p>
            {unansweredInStage > 0 && (
              <p>
                {isVietnamese
                  ? `Bạn vẫn còn ${unansweredInStage} câu chưa trả lời trong phần này.`
                  : `You still have ${unansweredInStage} unanswered question(s) in this section.`}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="rounded-xl px-4 text-xs font-bold cursor-pointer"
          >
            {isVietnamese ? 'Ở lại kiểm tra' : 'Stay & Review'}
          </Button>
          <Button
            type="button"
            onClick={onConfirmAdvance}
            className="rounded-xl bg-primary text-white hover:bg-primary-hover px-5 text-xs font-bold cursor-pointer shadow-md shadow-primary/20 gap-1.5"
          >
            <span>
              {isVietnamese ? `Sang phần ${nextLabel}` : `Continue to ${nextLabel}`}
            </span>
            <ArrowRight size={14} />
          </Button>
        </div>
      </div>
    </ViewportOverlay>
  )
}
