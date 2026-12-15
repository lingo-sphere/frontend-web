// Thẻ hiển thị đề thi đánh giá năng lực đầu vào theo phong cách card lượn sóng xanh ngọc và viền vàng kim hoàng gia.
'use client'

import { useId } from 'react'
import {
  Headphones,
  Clock,
  ClipboardCheck,
  Trophy,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Award,
  Users,
  Lock,
} from 'lucide-react'
import type { BackendToeicExam } from '@/features/toeic/services/exam.service'
import { useLanguage } from '@/hooks/use.language'

interface PlacementExamCardProps {
  exam: BackendToeicExam
  onStartExam: (examId: string) => void
  isVietnamese?: boolean
}

export function PlacementExamCard({
  exam,
  onStartExam,
  isVietnamese: isVietnameseProp,
}: PlacementExamCardProps) {
  const { isVietnamese: langIsVi } = useLanguage()
  const isVietnamese = isVietnameseProp ?? langIsVi
  const rawId = useId()
  const uniqueId = rawId.replace(/[^a-zA-Z0-9]/g, '')

  const is4Skills = Boolean(
    exam.skills_enabled === 'ALL' ||
    exam.skills_enabled === 'LRSW' ||
    exam.skills_enabled === '4SKILLS' ||
    exam.placement_type === '4SKILLS' ||
    exam.code?.includes('4skills')
  )

  const skillsText = is4Skills
    ? isVietnamese
      ? '4 Kỹ năng (Nghe, Đọc, Nói, Viết)'
      : '4 Skills (L, R, S, W)'
    : isVietnamese
    ? '2 Kỹ năng (Nghe & Đọc)'
    : '2 Skills (Listening & Reading)'

  const defaultDuration = is4Skills ? 60 : 40
  const durationText = `${exam.duration_minutes || defaultDuration} ${isVietnamese ? 'phút làm bài' : 'minutes'}`
  const questionsText = `${exam.total_questions || (is4Skills ? 60 : 40)} ${
    isVietnamese ? 'câu hỏi đánh giá' : 'assessment questions'
  }`
  const targetScoreText = is4Skills
    ? isVietnamese ? 'L&R 990 + S&W 400 chuẩn ETS' : 'L&R 990 + S&W 400 ETS standard'
    : isVietnamese ? 'Thang điểm 10 - 990 TOEIC chuẩn ETS' : 'Score Scale 10 - 990 ETS standard'
  const totalParticipants = exam.total_participants
  const totalAttempts = exam.total_attempts
  const participantsBadgeText = isVietnamese
    ? `${totalParticipants.toLocaleString()} người đã làm`
    : `${totalParticipants.toLocaleString()} participants`
  const participantsDetailText =
    totalAttempts > totalParticipants
      ? isVietnamese
        ? `${totalParticipants.toLocaleString()} người đã làm (${totalAttempts.toLocaleString()} lượt thi)`
        : `${totalParticipants.toLocaleString()} participants (${totalAttempts.toLocaleString()} attempts)`
      : participantsBadgeText

  const isBeingEdited = Boolean(exam.is_being_edited)

  return (
    <div
      role="button"
      tabIndex={isBeingEdited ? -1 : 0}
      aria-disabled={isBeingEdited}
      onClick={() => {
        if (isBeingEdited) return
        onStartExam(exam._id)
      }}
      onKeyDown={(e) => {
        if (isBeingEdited) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onStartExam(exam._id)
        }
      }}
      className={`@container group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[32px] border bg-surface dark:bg-card shadow-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
        isBeingEdited
          ? 'border-amber-400/70 opacity-90 cursor-not-allowed'
          : 'border-indigo-500/30 hover:-translate-y-1.5 hover:border-indigo-500/60 hover:shadow-2xl hover:shadow-indigo-950/20 cursor-pointer'
      }`}
    >
      <div className="relative min-h-[190px] sm:min-h-[210px] w-full overflow-hidden bg-[#151C6B]">
        <svg
          className="absolute inset-0 h-full w-full pointer-events-none"
          viewBox="0 0 900 450"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`greenGrad-${uniqueId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#12185C" />
              <stop offset="45%" stopColor="#1E25B8" />
              <stop offset="100%" stopColor="#2B35CE" />
            </linearGradient>
            <linearGradient id={`goldGrad-${uniqueId}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#eab308" />
              <stop offset="35%" stopColor="#f59e0b" />
              <stop offset="70%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <filter id={`ribbonShadow-${uniqueId}`} x="-10%" y="-10%" width="130%" height="160%">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.25" />
            </filter>
          </defs>

          <rect width="900" height="450" fill={`url(#greenGrad-${uniqueId})`} />

          <path
            d="M 0 365 C 160 385, 380 375, 580 315 C 730 270, 835 210, 900 155 L 900 450 L 0 450 Z"
            fill="currentColor"
            className="text-surface dark:text-card"
          />

          <path
            d="M 900 155 C 835 210, 730 270, 580 315 C 380 375, 160 385, 0 365 L 0 389 C 160 409, 385 399, 588 339 C 738 294, 842 234, 900 179 Z"
            fill={`url(#goldGrad-${uniqueId})`}
            filter={`url(#ribbonShadow-${uniqueId})`}
          />

          <path
            d="M 0 389 C 60 389, 175 408, 220 450 L 0 450 Z"
            fill="currentColor"
            className="text-surface-subtle/70 dark:text-surface-subtle/30"
          />
        </svg>

        <div className="relative z-10 flex h-full flex-col justify-between p-6 pb-12 sm:p-8 sm:pb-14">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-0 pr-2 sm:pr-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-200 border border-indigo-400/30 backdrop-blur-xs">
                  <ShieldCheck size={12} className="text-indigo-300" />
                  <span>{isVietnamese ? 'ĐỀ THI ĐẦU VÀO' : 'PLACEMENT TEST'}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 border border-amber-400/30 backdrop-blur-xs">
                  <Sparkles size={11} className="text-amber-300" />
                  <span>{isVietnamese ? 'MIỄN PHÍ' : 'FREE ACCESS'}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-emerald-200 border border-emerald-300/35 backdrop-blur-xs">
                  <Users size={11} className="text-emerald-300" />
                  <span>{participantsBadgeText}</span>
                </span>
              </div>

              <h3 className="text-lg @2xl:text-2xl font-black uppercase tracking-wide text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] line-clamp-2 break-words">
                {exam.title}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-indigo-50/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] line-clamp-2 leading-relaxed">
                {exam.description ||
                  (isVietnamese
                    ? 'Bộ đề thi chuẩn hóa ETS định vị chính xác năng lực và đề xuất lộ trình học tập AI'
                    : 'Standardized ETS exam for comprehensive skill evaluation and AI learning pathway')}
              </p>
            </div>

            <div className="hidden sm:flex shrink-0 items-center gap-1 rounded-2xl bg-[#12185C]/85 px-3 py-1.5 text-xs font-bold text-white border border-indigo-300/35 shadow-xs backdrop-blur-md">
              <Award size={14} className="text-amber-300" />
              <span>{is4Skills ? 'L&R 990 • S&W 400' : 'ETS 990'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex-1 p-6 sm:p-7 pt-4 sm:pt-5 bg-surface dark:bg-card">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5 sm:gap-6 shrink-0">
            <div className="flex flex-col items-center justify-center text-center">
              <div className="relative flex h-16 w-16 sm:h-18 sm:w-18 items-center justify-center rounded-full border-2 border-amber-400/80 bg-gradient-to-b from-surface to-surface-subtle shadow-md dark:border-amber-400/60">
                <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-slate-900 dark:bg-slate-800 text-amber-400 shadow-inner">
                  <Trophy size={24} className="animate-pulse" />
                </div>
              </div>
              <span className="mt-2 text-[11px] font-black tracking-wider uppercase text-slate-800 dark:text-slate-100">
                LINGOSPHERE
              </span>
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                ETS ASSESSMENT
              </span>
            </div>

            <div className="hidden sm:block h-28 w-[1.5px] bg-slate-200 dark:bg-slate-700/80 shrink-0" />
          </div>

          <div className="flex-1 basis-56 space-y-2.5 min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 dark:bg-slate-800 text-white shadow-xs">
                <Headphones size={15} />
              </div>
              <div className="flex items-baseline gap-1.5 text-xs truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {isVietnamese ? 'Kỹ năng:' : 'Skills:'}
                </span>
                <span className="font-extrabold text-text-primary truncate">{skillsText}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs">
                <Clock size={15} />
              </div>
              <div className="flex items-baseline gap-1.5 text-xs truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {isVietnamese ? 'Thời lượng:' : 'Duration:'}
                </span>
                <span className="font-extrabold text-text-primary truncate">{durationText}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 dark:bg-slate-800 text-white shadow-xs">
                <ClipboardCheck size={15} />
              </div>
              <div className="flex items-baseline gap-1.5 text-xs truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {isVietnamese ? 'Cấu trúc:' : 'Structure:'}
                </span>
                <span className="font-extrabold text-text-primary truncate">{questionsText}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs">
                <Trophy size={15} />
              </div>
              <div className="flex items-baseline gap-1.5 text-xs truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {isVietnamese ? 'Thang điểm:' : 'Scale:'}
                </span>
                <span className="font-extrabold text-text-primary truncate">{targetScoreText}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xs">
                <Users size={15} />
              </div>
              <div className="flex items-baseline gap-1.5 text-xs truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {isVietnamese ? 'Đã tham gia:' : 'Participants:'}
                </span>
                <span className="font-extrabold text-text-primary truncate">{participantsDetailText}</span>
              </div>
            </div>
          </div>

          <div className="flex w-full @2xl:w-auto flex-col items-end gap-2 shrink-0">
            {isBeingEdited ? (
              <div className="w-full @2xl:max-w-[260px] rounded-2xl border border-amber-300/90 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 text-left">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                  <Lock size={14} className="shrink-0" />
                  <span>{isVietnamese ? 'Bài thi chưa sẵn sàng' : 'Exam not ready'}</span>
                </div>
                <p className="mt-1 text-[11px] font-medium leading-snug text-amber-700 dark:text-amber-300/90">
                  {isVietnamese
                    ? 'Bài thi này chưa sẵn sàng vì đang được chỉnh sửa bởi quản trị viên.'
                    : 'This exam is not ready because it is currently being edited by an administrator.'}
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onStartExam(exam._id)
                }}
                className="w-full @2xl:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white font-black text-xs sm:text-sm px-6 py-3.5 shadow-lg shadow-indigo-900/25 transition-all cursor-pointer group-hover:scale-105 active:scale-95"
              >
                <span>{isVietnamese ? 'Bắt đầu làm bài thi' : 'Start Placement Exam'}</span>
                <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

