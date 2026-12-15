// Thẻ bài thi thử thách cuối chương mở khóa chương tiếp theo trong thanh mục lục.
'use client'

import {
  CheckCircle2,
  Crown,
  FileText,
  Lock,
  Mic,
  RotateCcw,
  Target,
  Trophy,
  Volume2,
} from 'lucide-react'
import type { Chapter } from '@/features/courses/types/course'

interface CourseSidebarChallengeTestCardProps {
  chapter: Chapter
  chIdx: number
  questionsCount: number
  passingScore: number
  challengeScore: number
  isPassedChallenge: boolean
  hasTakenChallenge: boolean
  isChapterLocked: boolean
  isBeingEdited?: boolean
  isEnrolled: boolean
  prevChapterOrder: number | string
  onTakeTest?: () => void
}

export function CourseSidebarChallengeTestCard({
  chapter,
  questionsCount,
  passingScore,
  challengeScore,
  isPassedChallenge,
  hasTakenChallenge,
  isChapterLocked,
  isBeingEdited = false,
  isEnrolled,
  prevChapterOrder,
  onTakeTest,
}: CourseSidebarChallengeTestCardProps) {
  if (questionsCount <= 0) return null

  return (
    <div
      onClick={onTakeTest}
      className={`group space-y-2.5 rounded-xl border p-3.5 transition-all ${
        isBeingEdited
          ? 'border-amber-300/90 bg-amber-50/75 opacity-90 cursor-not-allowed dark:border-amber-800/60 dark:bg-amber-950/30'
          : isChapterLocked
          ? 'border-amber-200/80 bg-amber-50/45 opacity-80 cursor-pointer dark:border-amber-900/50 dark:bg-amber-950/20'
          : isPassedChallenge
            ? 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-card to-card hover:border-emerald-300 shadow-2xs cursor-pointer dark:border-emerald-800/50 dark:from-emerald-950/35'
            : hasTakenChallenge
              ? 'border-amber-300/80 bg-gradient-to-br from-amber-50/80 via-card to-card hover:border-amber-400 shadow-2xs cursor-pointer dark:border-amber-800/50 dark:from-amber-950/35'
              : 'border-indigo-200/90 bg-gradient-to-br from-indigo-50/80 via-card to-sky-50/45 hover:border-indigo-300 hover:shadow-sm cursor-pointer dark:border-indigo-800/50 dark:from-indigo-950/35 dark:via-card dark:to-sky-950/20'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
            isChapterLocked
              ? 'bg-amber-500/85'
              : isPassedChallenge
                ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-600/20'
                : hasTakenChallenge
                  ? 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/20'
                  : 'bg-gradient-to-br from-[#232DC4] to-[#4f46e5] shadow-indigo-600/20'
          }`}
        >
          {isChapterLocked ? (
            <Lock size={15} />
          ) : isPassedChallenge ? (
            <CheckCircle2 size={16} />
          ) : hasTakenChallenge ? (
            <RotateCcw size={15} />
          ) : isEnrolled ? (
            <Trophy size={15} />
          ) : (
            <Lock size={15} />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div
            className={`text-xs font-extrabold leading-snug ${
              isPassedChallenge
                ? 'text-emerald-800 dark:text-emerald-300'
                : hasTakenChallenge
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-text-primary group-hover:text-indigo-700 dark:group-hover:text-indigo-300'
            }`}
          >
            Bài test thử thách cuối chương
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isPassedChallenge ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Crown size={10} className="text-amber-500" />
                <span>Đạt {challengeScore}%</span>
              </span>
            ) : hasTakenChallenge ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                <RotateCcw size={10} />
                <span>Chưa đạt ({challengeScore}%)</span>
              </span>
            ) : (
              <span className="rounded-md border border-indigo-200/80 bg-indigo-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                Yêu cầu {passingScore}%
              </span>
            )}

            {Boolean(
              chapter.test_audio_url ||
                chapter.challenge_audio_url ||
                chapter.audio_url,
            ) && (
              <span className="inline-flex items-center gap-1 rounded-md border border-sky-200/80 bg-sky-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300">
                <Volume2 size={9} />
                <span>Audio</span>
              </span>
            )}

            {Boolean(
              chapter.test_speaking_prompt || chapter.test_speaking_file_url,
            ) && (
              <span className="inline-flex items-center gap-1 rounded-md border border-rose-200/80 bg-rose-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300">
                <Mic size={9} />
                <span>Speaking</span>
              </span>
            )}

            {Boolean(
              chapter.test_writing_prompt || chapter.test_writing_file_url,
            ) && (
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
            : isChapterLocked
            ? `Vượt qua bài test Chương ${prevChapterOrder} để mở khóa`
            : isPassedChallenge
              ? `Kỷ lục ${challengeScore}% • Đã mở khóa chương tiếp theo`
              : hasTakenChallenge
                ? `Cần tối thiểu ${passingScore}% để mở khóa chương tiếp`
                : `${questionsCount} câu • Đạt ${passingScore}% để mở khóa chương tiếp`}
        </p>

        {isBeingEdited ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
            <Lock size={11} />
            <span>Đang chỉnh sửa</span>
          </span>
        ) : isChapterLocked ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
            <Lock size={11} />
            <span>Khóa</span>
          </span>
        ) : isEnrolled ? (
          isPassedChallenge ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 transition group-hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              <RotateCcw size={11} />
              <span>Luyện lại</span>
            </span>
          ) : hasTakenChallenge ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-2xs transition group-hover:bg-amber-600">
              <RotateCcw size={11} />
              <span>Làm lại</span>
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm shadow-indigo-600/20 transition group-hover:brightness-105">
              <Target size={11} />
              <span>Làm thử thách</span>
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
