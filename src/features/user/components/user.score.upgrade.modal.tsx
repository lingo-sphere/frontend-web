// Modal xác nhận cập nhật điểm số mới vào hồ sơ năng lực học viên (kỷ lục mới hoặc kết quả test đầu vào)
'use client'

import { useState } from 'react'
import {
  Trophy,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ClipboardCheck,
  Headphones,
  BookOpen,
  Mic,
  FileEdit,
  X,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/button'
import { useLanguage } from '@/hooks/use.language'
import { ViewportOverlay } from '@/components/viewport.overlay'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface UpgradeScoreBreakdown {
  total: number
  listening?: number
  reading?: number
  speaking?: number
  writing?: number
  skillsType?: '2SKILLS' | '4SKILLS'
}

interface UserScoreUpgradeModalProps {
  open: boolean
  onClose: () => void
  examTitle: string
  currentScores: UpgradeScoreBreakdown
  newScores: UpgradeScoreBreakdown
  currentTargetScore?: number
  onConfirm: () => Promise<void> | void
  /** record: điểm cao hơn hồ sơ (kỷ lục mới); placement: kết quả test đầu vào, có thể cao hoặc thấp hơn */
  variant?: 'record' | 'placement'
}

export function UserScoreUpgradeModal({
  open,
  onClose,
  examTitle,
  currentScores,
  newScores,
  currentTargetScore,
  onConfirm,
  variant = 'record',
}: UserScoreUpgradeModalProps) {
  useUiLanguage()
  const { isVietnamese: isVi } = useLanguage()
  const [isUpdating, setIsUpdating] = useState(false)

  if (!open) return null

  const is4Skills =
    newScores.skillsType === '4SKILLS' ||
    Boolean(
      (newScores.speaking && newScores.speaking > 0) ||
      (newScores.writing && newScores.writing > 0) ||
      (currentScores.speaking && currentScores.speaking > 0) ||
      (currentScores.writing && currentScores.writing > 0)
    )

  const currentListening = currentScores.listening ?? 0
  const currentReading = currentScores.reading ?? 0
  const currentSpeaking = currentScores.speaking ?? 0
  const currentWriting = currentScores.writing ?? 0
  const currentLrTotal =
    currentListening + currentReading > 0
      ? Math.min(990, currentListening + currentReading)
      : Math.min(990, Math.max(0, currentScores.total))
  const currentSwTotal = Math.min(400, Math.max(0, currentSpeaking + currentWriting))

  const newListening = newScores.listening ?? 0
  const newReading = newScores.reading ?? 0
  const newSpeaking = newScores.speaking ?? 0
  const newWriting = newScores.writing ?? 0
  const newLrTotal =
    newListening + newReading > 0
      ? Math.min(990, newListening + newReading)
      : Math.min(990, Math.max(0, newScores.total))
  const newSwTotal = Math.min(400, Math.max(0, newSpeaking + newWriting))

  const lrDiff = newLrTotal - currentLrTotal
  const swDiff = newSwTotal - currentSwTotal
  const isImproved = lrDiff > 0 || (is4Skills && swDiff > 0 && lrDiff >= 0)
  const isLower = !isImproved && (lrDiff < 0 || (is4Skills && swDiff < 0))
  const isRecord = variant === 'record' && isImproved
  const maxLrScore = 990

  const normalizedTarget =
    currentTargetScore && currentTargetScore > 0
      ? Math.min(maxLrScore, currentTargetScore)
      : undefined

  const willNeedTargetBump =
    normalizedTarget !== undefined &&
    newLrTotal >= normalizedTarget &&
    newLrTotal < maxLrScore

  const suggestedTarget = willNeedTargetBump
    ? Math.min(maxLrScore, Math.max(newLrTotal + 25, Math.ceil((newLrTotal + 50) / 10) * 10))
    : normalizedTarget

  const handleConfirmUpdate = async () => {
    setIsUpdating(true)
    try {
      await onConfirm()
      onClose()
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <ViewportOverlay className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain bg-surface border border-border/80 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5 animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-text-tertiary hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-xs ${
              isRecord
                ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                : 'bg-primary/10 text-primary border-primary/20'
            }`}
          >
            {isRecord ? <Trophy size={24} /> : <ClipboardCheck size={24} />}
          </div>
          <div className="space-y-1 pr-6">
            <div className="flex items-center gap-2">
              {isRecord ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                  <Sparkles size={11} /> {isVi ? 'Kỷ lục mới' : 'New Record'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  <ClipboardCheck size={11} /> {isVi ? 'Kết quả test đầu vào' : 'Placement result'}
                </span>
              )}
            </div>
            <h3 className="text-lg font-black text-text-primary tracking-tight">
              {isVi ? 'Cập nhật điểm mới vào hồ sơ?' : 'Update your profile with this score?'}
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              {isRecord ? (
                isVi ? (
                  <>
                    Bạn vừa hoàn thành xuất sắc <strong className="text-text-primary">{examTitle}</strong> với điểm số vượt trội so với hồ sơ hiện tại.
                  </>
                ) : (
                  <>
                    You just excelled in <strong className="text-text-primary">{examTitle}</strong> with a higher score than your current profile record.
                  </>
                )
              ) : isVi ? (
                <>
                  Bạn vừa hoàn thành <strong className="text-text-primary">{examTitle}</strong>.{' '}
                  {isLower
                    ? tUi('Kết quả lần này thấp hơn điểm hồ sơ hiện tại. Cập nhật để lộ trình và khóa học gợi ý sát với trình độ thực tế của bạn.')
                    : isImproved
                      ? tUi('Kết quả lần này cao hơn điểm hồ sơ hiện tại. Cập nhật để hồ sơ phản ánh đúng trình độ mới.')
                      : tUi('Cập nhật để hồ sơ phản ánh đúng kết quả bài test đầu vào mới nhất.')}
                </>
              ) : (
                <>
                  You just completed <strong className="text-text-primary">{examTitle}</strong>.{' '}
                  {isLower
                    ? 'This result is lower than your current profile score. Update it so your study path matches your actual level.'
                    : isImproved
                      ? 'This result is higher than your current profile score. Update your profile to reflect your new level.'
                      : 'Update your profile with your latest placement result.'}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-surface-subtle/70 border border-border/60 space-y-2">
            <span className="text-[11px] font-bold text-text-tertiary block">
              {isVi ? 'Điểm hồ sơ hiện tại' : 'Current Profile Score'}
            </span>
            {is4Skills ? (
              <div className="space-y-0.5 tabular-nums">
                <div className="text-lg font-black text-text-secondary">
                  <span className="text-[11px] font-extrabold uppercase text-text-tertiary mr-1">
                    L&R
                  </span>
                  {currentLrTotal > 0 ? `${currentLrTotal}/990` : '--'}
                </div>
                <div className="text-sm font-extrabold text-text-secondary">
                  <span className="text-[11px] font-bold uppercase text-text-tertiary mr-1">
                    S&W
                  </span>
                  {currentSwTotal > 0 || currentLrTotal > 0 ? `${currentSwTotal}/400` : '--'}
                </div>
              </div>
            ) : (
              <div className="text-2xl font-black text-text-secondary tabular-nums">
                {currentLrTotal > 0 ? (
                  <>
                    <span className="text-xs font-extrabold uppercase text-text-tertiary mr-1">
                      L&R
                    </span>
                    {currentLrTotal}
                    <span className="text-xs font-semibold text-text-tertiary ml-0.5">
                      /990
                    </span>
                  </>
                ) : (
                  '--'
                )}
              </div>
            )}
            <div className="space-y-1 pt-1 border-t border-border/40 text-[11px] text-text-tertiary">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Headphones size={11} className="text-indigo-500" /> {isVi ? 'Nghe:' : 'Listening:'}
                </span>
                <span className="font-bold text-text-primary tabular-nums">
                  {currentListening}/495
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <BookOpen size={11} className="text-rose-500" /> {isVi ? 'Đọc:' : 'Reading:'}
                </span>
                <span className="font-bold text-text-primary tabular-nums">
                  {currentReading}/495
                </span>
              </div>
              {is4Skills && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Mic size={11} className="text-blue-500" /> {isVi ? 'Nói:' : 'Speaking:'}
                    </span>
                    <span className="font-bold text-text-primary tabular-nums">
                      {currentSpeaking}/200
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <FileEdit size={11} className="text-amber-500" /> {isVi ? 'Viết:' : 'Writing:'}
                    </span>
                    <span className="font-bold text-text-primary tabular-nums">
                      {currentWriting}/200
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 space-y-2 relative overflow-hidden">
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <span className="text-[11px] font-bold text-primary block">
                {isVi ? 'Điểm bài thi mới' : 'New Exam Score'}
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {lrDiff < 0 && (
                  <span className="inline-flex items-center text-[10px] font-black text-rose-600 dark:text-rose-400 bg-rose-500/10 dark:bg-rose-950/40 px-1.5 py-0.5 rounded-md tabular-nums">
                    <ArrowDownRight size={11} />
                    {is4Skills ? `L&R ${lrDiff}` : `${lrDiff}${isVi ? 'đ' : ' pts'}`}
                  </span>
                )}
                {is4Skills && swDiff < 0 && (
                  <span className="inline-flex items-center text-[10px] font-black text-rose-600 dark:text-rose-400 bg-rose-500/10 dark:bg-rose-950/40 px-1.5 py-0.5 rounded-md tabular-nums">
                    <ArrowDownRight size={11} />
                    S&W {swDiff}
                  </span>
                )}
                {lrDiff > 0 && (
                  <span className="inline-flex items-center text-[10px] font-black text-indigo-600 bg-indigo-500/10 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-md tabular-nums">
                    <ArrowUpRight size={11} />
                    {is4Skills ? `L&R +${lrDiff}` : `+${lrDiff}${isVi ? 'đ' : ' pts'}`}
                  </span>
                )}
                {is4Skills && swDiff > 0 && (
                  <span className="inline-flex items-center text-[10px] font-black text-violet-600 dark:text-violet-400 bg-violet-500/10 dark:bg-violet-950/40 px-1.5 py-0.5 rounded-md tabular-nums">
                    <ArrowUpRight size={11} />
                    S&W +{swDiff}
                  </span>
                )}
              </div>
            </div>
            {is4Skills ? (
              <div className="space-y-0.5 tabular-nums">
                <div className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-600">
                  <span className="text-[11px] font-extrabold uppercase text-primary/80 mr-1">
                    L&R
                  </span>
                  {newLrTotal}/990
                </div>
                <div className="text-sm font-extrabold text-violet-600 dark:text-violet-400">
                  <span className="text-[11px] font-bold uppercase text-violet-500/80 mr-1">
                    S&W
                  </span>
                  {newSwTotal}/400
                </div>
              </div>
            ) : (
              <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-600 tabular-nums">
                <span className="text-xs font-extrabold uppercase text-primary/80 mr-1">
                  L&R
                </span>
                {newLrTotal}
                <span className="text-xs font-semibold text-text-tertiary ml-0.5">
                  /990
                </span>
              </div>
            )}
            <div className="space-y-1 pt-1 border-t border-primary/10 text-[11px] text-text-tertiary">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-text-secondary">
                  <Headphones size={11} className="text-indigo-500" /> {isVi ? 'Nghe:' : 'Listening:'}
                </span>
                <span className="font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {newListening}/495
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-text-secondary">
                  <BookOpen size={11} className="text-rose-500" /> {isVi ? 'Đọc:' : 'Reading:'}
                </span>
                <span className="font-black text-rose-600 dark:text-rose-400 tabular-nums">
                  {newReading}/495
                </span>
              </div>
              {is4Skills && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-text-secondary">
                      <Mic size={11} className="text-blue-500" /> {isVi ? 'Nói:' : 'Speaking:'}
                    </span>
                    <span className="font-black text-blue-600 dark:text-blue-400 tabular-nums">
                      {newSpeaking}/200
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-text-secondary">
                      <FileEdit size={11} className="text-amber-500" /> {isVi ? 'Viết:' : 'Writing:'}
                    </span>
                    <span className="font-black text-amber-600 dark:text-amber-400 tabular-nums">
                      {newWriting}/200
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {willNeedTargetBump && (
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-2.5 text-xs text-indigo-900 dark:text-indigo-200">
            <CheckCircle2 size={16} className="text-indigo-600 shrink-0 mt-0.5" />
            <span>
              {isVi ? (
                <>
                  Điểm L&R mới đã chạm mốc mục tiêu L&R cũ ({normalizedTarget}/990). Khi cập nhật, mục tiêu L&R sẽ tự động được nâng lên <strong>{suggestedTarget}/990</strong> để bạn tiếp tục bứt phá.
                </>
              ) : (
                <>
                  Your new L&R score reached your previous target ({normalizedTarget}/990). Updating will automatically raise your L&R target to <strong>{suggestedTarget}/990</strong> to keep you progressing.
                </>
              )}
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isUpdating}
            className="rounded-xl text-xs font-bold cursor-pointer"
          >
            {isVi ? 'Để sau (Giữ điểm cũ)' : 'Later (Keep old score)'}
          </Button>
          <Button
            type="button"
            onClick={handleConfirmUpdate}
            disabled={isUpdating}
            className="rounded-xl text-xs font-bold bg-gradient-to-r from-primary to-indigo-600 text-white cursor-pointer shadow-md hover:shadow-lg transition-all"
          >
            {isUpdating
              ? isVi
                ? 'Đang cập nhật...'
                : 'Updating...'
              : isVi
                ? 'Xác nhận cập nhật hồ sơ'
                : 'Confirm Profile Update'}
          </Button>
        </div>
      </div>
    </ViewportOverlay>
  )
}
