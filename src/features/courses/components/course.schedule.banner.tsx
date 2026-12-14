// Biểu ngữ nhắc nhở lịch học định kỳ và cảnh báo khóa chương học trong không gian khóa học.
'use client'

import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  BellRing,
  CalendarCheck2,
  Clock,
  Lock,
  RotateCcw,
  Settings2,
  X,
} from 'lucide-react'
import { useMounted } from '@/hooks/use.mounted'
import type { CourseChapterLockState } from '@/features/courses/types/schedule.types'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface UserScheduleData {
  reminder_time?: string
  reminder_days?: string[]
  is_reminder_enabled?: boolean
  study_duration_minutes?: number
  is_email_notification_enabled?: boolean
}

export function formatReminderDays(
  days?: string[],
  isVi: boolean = true,
): string {
  if (!days || days.length === 0 || days.length === 7) {
    return isVi ? 'Hàng ngày' : 'Every day'
  }
  const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6']
  const weekends = ['T7', 'CN']
  if (days.length === 5 && weekdays.every((d) => days.includes(d))) {
    return isVi ? 'Các ngày trong tuần (T2 - T6)' : 'Weekdays (Mon - Fri)'
  }
  if (days.length === 2 && weekends.every((d) => days.includes(d))) {
    return isVi ? 'Cuối tuần (T7, CN)' : 'Weekends (Sat, Sun)'
  }
  const labelMapVi: Record<string, string> = {
    T2: 'Thứ 2',
    T3: 'Thứ 3',
    T4: 'Thứ 4',
    T5: 'Thứ 5',
    T6: 'Thứ 6',
    T7: 'Thứ 7',
    CN: 'Chủ nhật',
  }
  const labelMapEn: Record<string, string> = {
    T2: 'Mon',
    T3: 'Tue',
    T4: 'Wed',
    T5: 'Thu',
    T6: 'Fri',
    T7: 'Sat',
    CN: 'Sun',
  }
  return days
    .map((d) => (isVi ? labelMapVi[d] || d : labelMapEn[d] || d))
    .join(', ')
}

export function formatReminderTime(
  time?: string,
  isVi: boolean = true,
): string {
  if (!time) return ''
  const [hStr, mStr] = time.split(':')
  const h = parseInt(hStr || '20', 10)
  const m = parseInt(mStr || '00', 10)
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`)
  const h12 = h % 12 === 0 ? 12 : h % 12
  const isPM = h >= 12
  if (isVi) {
    const period = isPM ? 'CH' : 'SA'
    return `${pad(h)}:${pad(m)} (${pad(h12)}:${pad(m)} ${period})`
  }
  const period = isPM ? 'PM' : 'AM'
  return `${pad(h12)}:${pad(m)} ${period}`
}

interface CourseScheduleBannerProps {
  schedule?: UserScheduleData | null
  lockState?: CourseChapterLockState | null
  onOpenModal: () => void
  onDismiss: () => void
  onCancelSchedule?: () => void
  onRetest?: () => void
}

export function CourseScheduleBanner({
  schedule,
  lockState,
  onOpenModal,
  onDismiss,
  onCancelSchedule,
  onRetest,
}: CourseScheduleBannerProps) {
  useUiLanguage()
  const { i18n } = useTranslation()
  const mounted = useMounted()
  const isVi = mounted ? i18n.language === 'vi' : true

  if (lockState?.is_locked) {
    const lockedOrder = lockState.locked_chapter_order || 2
    const retestOrder = lockState.retest_chapter_order || lockedOrder - 1
    return (
      <div className="relative overflow-hidden rounded-2xl border border-rose-300/80 bg-gradient-to-r from-rose-50/90 via-card to-card p-5 pl-6 shadow-xs dark:border-rose-800/60 dark:from-rose-950/40">
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 top-0 w-1 bg-rose-500"
        />
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-sm shadow-rose-500/25">
              <Lock size={20} />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-black text-rose-700 sm:text-base dark:text-rose-300">
                  {isVi
                    ? `Chương ${lockedOrder} đang bị khóa do vắng học 5 lần nhắc nhở`
                    : `Chapter ${lockedOrder} is locked due to 5 missed study reminders`}
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/80 bg-rose-100/80 px-2.5 py-0.5 text-[10.5px] font-extrabold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/70 dark:text-rose-300">
                  <AlertTriangle size={11} />
                  <span>{tUi('5/5 lần vắng')}</span>
                </span>
              </div>
              <p className="max-w-3xl text-xs leading-relaxed text-text-secondary">
                {isVi
                  ? `Để đảm bảo chuẩn đầu ra của khóa học, bạn cần làm lại bài kiểm tra Chương ${retestOrder} và đạt điểm tiêu chuẩn để mở khóa học tiếp tục Chương ${lockedOrder}.`
                  : `Please retake the Chapter ${retestOrder} test and achieve the passing score to unlock Chapter ${lockedOrder}.`}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {onRetest && (
                  <button
                    type="button"
                    onClick={onRetest}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-extrabold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>
                      {isVi
                        ? `Làm lại bài kiểm tra Chương ${retestOrder}`
                        : `Retake Chapter ${retestOrder} Test`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenModal}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/90 bg-card px-3.5 text-xs font-bold text-text-primary transition hover:bg-surface-subtle cursor-pointer"
                >
                  <Settings2 size={13} />
                  <span>{isVi ? 'Đổi lịch nhắc học' : 'Change Schedule'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const hasActiveSchedule = Boolean(
    schedule?.is_reminder_enabled && schedule?.reminder_time,
  )
  const formattedDays = formatReminderDays(schedule?.reminder_days, isVi)
  const formattedTime = formatReminderTime(schedule?.reminder_time, isVi)

  return (
    <div className="relative flex flex-col items-start justify-between gap-3 overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/75 via-card to-sky-50/55 px-4 py-3.5 pr-10 shadow-2xs md:flex-row md:items-center dark:border-indigo-800/50 dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25">
      <div className="flex items-center gap-3.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
            hasActiveSchedule
              ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-600/20'
              : 'bg-gradient-to-br from-[#232DC4] to-[#4f46e5] shadow-indigo-600/20'
          }`}
        >
          {hasActiveSchedule ? (
            <CalendarCheck2 size={18} />
          ) : (
            <Clock size={18} />
          )}
        </div>

        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-extrabold text-text-primary sm:text-sm">
              {hasActiveSchedule
                ? isVi
                  ? 'Lịch nhắc học đang hoạt động'
                  : 'Study Schedule Active'
                : isVi
                  ? 'Lên lịch học tập hàng ngày'
                  : 'Daily Study Schedule'}
            </h3>
            {hasActiveSchedule && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/90 bg-indigo-50 px-2 py-0.5 text-[10.5px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300">
                <BellRing size={10} />
                <span>{formattedTime}</span>
              </span>
            )}
            {Boolean(lockState && lockState.violation_count > 0) && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[10.5px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                <AlertTriangle size={10} />
                <span>
                  {isVi
                    ? `Vắng học: ${lockState?.violation_count}/5`
                    : `Absence: ${lockState?.violation_count}/5`}
                </span>
              </span>
            )}
          </div>

          <p className="max-w-2xl text-xs text-text-secondary">
            {hasActiveSchedule ? (
              isVi ? (
                <>
                  Email nhắc học lúc{' '}
                  <strong className="font-extrabold text-text-primary">
                    {formattedTime}
                  </strong>{' '}
                  ({formattedDays}).
                </>
              ) : (
                <>
                  Email reminders at{' '}
                  <strong className="font-extrabold text-text-primary">
                    {formattedTime}
                  </strong>{' '}
                  ({formattedDays}).
                </>
              )
            ) : isVi ? (
              'Duy trì thói quen học ngắt quãng mỗi ngày giúp tối ưu khả năng ghi nhớ và tăng tốc điểm số TOEIC.'
            ) : (
              'Learning a little each day builds consistency and accelerates your TOEIC progress.'
            )}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end md:self-center">
        {hasActiveSchedule ? (
          <>
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200/90 bg-indigo-50 px-3.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
            >
              <Settings2 size={13} />
              <span>{isVi ? 'Đổi lịch' : 'Edit'}</span>
            </button>
            {onCancelSchedule && (
              <button
                type="button"
                onClick={onCancelSchedule}
                className="inline-flex h-9 items-center rounded-xl border border-border/90 bg-card px-3 text-xs font-bold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex h-9 items-center rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-4 text-xs font-extrabold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-105 cursor-pointer"
          >
            {isVi ? 'Lên lịch học' : 'Get started'}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onDismiss}
        className="absolute right-3 top-3 rounded-lg p-1 text-text-tertiary transition hover:bg-surface-hover hover:text-text-primary cursor-pointer"
        title={isVi ? 'Đóng' : 'Close'}
      >
        <X size={14} />
      </button>
    </div>
  )
}
