// Thẻ bài thi tốt nghiệp cuối khóa (Exit Test) trong thanh mục lục bên phải.
'use client'

import {
  CheckCircle2,
  Crown,
  FileText,
  Lock,
  Mic,
  RotateCcw,
  Trophy,
  Volume2,
} from 'lucide-react'
import type { FinalTestAttemptItem } from '@/features/courses/types/course'
import { toast } from '@/store/toast.store'
import { tUi } from '@/i18n/ui.text'

interface CourseSidebarFinalExamCardProps {
  finalTestQuestionsCount: number
  finalTestScore?: number
  finalTestAttempts?: FinalTestAttemptItem[]
  finalTestAudioUrl?: string
  finalTestSpeakingPrompt?: string
  finalTestSpeakingFileUrl?: string
  finalTestWritingPrompt?: string
  finalTestWritingFileUrl?: string
  allChaptersPassed: boolean
  isEnrolled: boolean
  isBeingEdited?: boolean
  onTakeTest?: () => void
}

export function CourseSidebarFinalExamCard({
  finalTestQuestionsCount,
  finalTestScore,
  finalTestAttempts = [],
  finalTestAudioUrl,
  finalTestSpeakingPrompt,
  finalTestSpeakingFileUrl,
  finalTestWritingPrompt,
  finalTestWritingFileUrl,
  allChaptersPassed,
  isEnrolled,
  isBeingEdited = false,
  onTakeTest,
}: CourseSidebarFinalExamCardProps) {
  if (finalTestQuestionsCount <= 0) return null

  const displayScore =
    finalTestScore !== undefined && finalTestScore !== null
      ? finalTestScore
      : Array.isArray(finalTestAttempts) && finalTestAttempts.length > 0
        ? Math.max(
            ...finalTestAttempts.map((a: FinalTestAttemptItem) =>
              Number(a?.score || 0),
            ),
          )
        : 0

  const hasCompletedTest =
    (finalTestScore !== undefined &&
      finalTestScore !== null &&
      finalTestScore > 0) ||
    (Array.isArray(finalTestAttempts) && finalTestAttempts.length > 0)

  const isUnlocked = isEnrolled && (allChaptersPassed || hasCompletedTest)

  return (
    <div
      onClick={() => {
        if (isBeingEdited) {
          toast.warning(
            tUi('Bài thi này chưa sẵn sàng vì đang được chỉnh sửa bởi quản trị viên. Vui lòng thử lại sau.'),
          )
          return
        }
        if (isEnrolled) onTakeTest?.()
      }}
      className={`group space-y-2.5 rounded-2xl border p-4 transition-all ${
        isBeingEdited
          ? 'border-amber-300/90 bg-amber-50/75 opacity-90 cursor-not-allowed dark:border-amber-800/60 dark:bg-amber-950/30'
          : !isEnrolled
          ? 'border-border/80 bg-surface-subtle/60 opacity-75 cursor-not-allowed'
          : !isUnlocked
            ? 'border-amber-200/90 bg-gradient-to-br from-amber-50/75 via-card to-card hover:border-amber-300 cursor-pointer dark:border-amber-900/50 dark:from-amber-950/30'
            : hasCompletedTest
              ? 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-card to-card shadow-2xs hover:border-emerald-300 cursor-pointer dark:border-emerald-800/50 dark:from-emerald-950/35'
              : 'border-indigo-300/90 bg-gradient-to-br from-indigo-50/85 via-card to-violet-50/45 shadow-xs hover:border-indigo-400 hover:shadow-sm cursor-pointer dark:border-indigo-800/60 dark:from-indigo-950/40 dark:via-card dark:to-violet-950/25'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
            !isUnlocked
              ? 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/20'
              : hasCompletedTest
                ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-600/20'
                : 'bg-gradient-to-br from-[#232DC4] to-[#7c3aed] shadow-indigo-600/25'
          }`}
        >
          {!isUnlocked ? (
            <Lock size={16} />
          ) : hasCompletedTest ? (
            <CheckCircle2 size={18} />
          ) : (
            <Trophy size={18} />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-black text-text-primary">
              {tUi('Bài thi tốt nghiệp cuối khóa (Exit Test)')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isUnlocked ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                <Lock size={9} />
                <span>{tUi('Đang khóa')}</span>
              </span>
            ) : hasCompletedTest ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Crown size={10} className="text-amber-500" />
                <span>{tUi('Kỷ lục:')} {displayScore}%</span>
              </span>
            ) : null}

            {Boolean(finalTestAudioUrl) && (
              <span className="inline-flex items-center gap-1 rounded-md border border-sky-200/80 bg-sky-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300">
                <Volume2 size={9} />
                <span>{tUi('Audio đề thi')}</span>
              </span>
            )}

            {Boolean(finalTestSpeakingPrompt || finalTestSpeakingFileUrl) && (
              <span className="inline-flex items-center gap-1 rounded-md border border-rose-200/80 bg-rose-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300">
                <Mic size={9} />
                <span>Speaking</span>
              </span>
            )}

            {Boolean(finalTestWritingPrompt || finalTestWritingFileUrl) && (
              <span className="inline-flex items-center gap-1 rounded-md border border-violet-200/80 bg-violet-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-violet-700 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-300">
                <FileText size={9} />
                <span>Writing</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5 border-t border-border/60 pt-2.5">
        <p className="min-w-0 flex-1 text-[11px] leading-snug text-text-secondary">
          {isBeingEdited
            ? 'Bài thi này chưa sẵn sàng vì đang được chỉnh sửa bởi quản trị viên'
            : !isEnrolled
            ? 'Cần đăng ký khóa học để mở khóa bài thi tốt nghiệp'
            : !isUnlocked
              ? 'Vượt qua bài test thử thách của tất cả các chương để mở khóa'
              : hasCompletedTest
                ? `Cao nhất: ${displayScore}%${Array.isArray(finalTestAttempts) && finalTestAttempts.length > 0 ? ` • ${finalTestAttempts.length} lần thi` : ''}`
                : `${finalTestQuestionsCount} câu • Đánh giá năng lực toàn khóa để cấp chứng chỉ`}
        </p>

        {isBeingEdited ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
            <Lock size={11} />
            <span>Đang chỉnh sửa</span>
          </span>
        ) : isEnrolled ? (
          !isUnlocked ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <Lock size={11} />
              <span>Khóa</span>
            </span>
          ) : hasCompletedTest ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-700 transition group-hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              <RotateCcw size={11} />
              <span>Thi lại</span>
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-[#232DC4] to-[#7c3aed] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition group-hover:brightness-105">
              <Trophy size={11} />
              <span>Bắt đầu làm</span>
            </span>
          )
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-surface-subtle px-2.5 py-1 text-[11px] font-bold text-text-tertiary">
            <Lock size={11} />
            <span>Khóa</span>
          </span>
        )}
      </div>
    </div>
  )
}
