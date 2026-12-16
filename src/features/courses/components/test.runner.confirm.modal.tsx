// Modal xác nhận bắt đầu, rời khỏi hoặc nộp bài thi cho học viên.
'use client'

import { AlertTriangle, Send, Loader2, Trophy, Clock, HelpCircle } from 'lucide-react'
import { Button } from '@/components/button'
import { useLanguage } from '@/hooks/use.language'
import { ViewportOverlay } from '@/components/viewport.overlay'

export interface TestRunnerStartConfirmModalProps {
  isOpen: boolean
  title: string
  skillsText?: string
  durationMinutes?: number
  totalQuestions?: number
  description?: string
  is4Skills?: boolean
  isLoading?: boolean
  onCancel: () => void
  onConfirmStart: () => void
}

export function TestRunnerStartConfirmModal({
  isOpen,
  title,
  skillsText,
  durationMinutes,
  totalQuestions,
  description,
  is4Skills = false,
  isLoading = false,
  onCancel,
  onConfirmStart,
}: TestRunnerStartConfirmModalProps) {
  const { isVietnamese: isVi } = useLanguage()
  if (!isOpen) return null

  return (
    <ViewportOverlay
      style={{ zIndex: 10000 }}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150"
    >
      <div className="w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl bg-surface border border-border shadow-2xl p-6 sm:p-7 space-y-5 animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0">
            <Trophy size={24} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-text-primary">
              {isVi ? 'Xác nhận bắt đầu làm bài thi' : 'Confirm start exam'}
            </h3>
            <p className="text-xs leading-snug text-text-secondary">{title}</p>
          </div>
        </div>

        {description && (
          <p className="text-xs text-text-secondary leading-relaxed bg-surface-subtle p-3 rounded-xl border border-border">
            {description}
          </p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1.45fr] gap-2.5 text-xs">
          {durationMinutes !== undefined && durationMinutes > 0 && (
            <div className="p-3 rounded-2xl bg-surface-subtle border border-border space-y-1">
              <span className="text-[11px] text-text-tertiary block">
                {isVi ? 'Thời gian làm bài' : 'Duration'}
              </span>
              <span className="font-bold text-text-primary flex items-center gap-1.5">
                <Clock size={13} className="text-primary" />
                {durationMinutes} {isVi ? 'phút' : 'min'}
              </span>
            </div>
          )}

          {totalQuestions !== undefined && totalQuestions > 0 && (
            <div className="p-3 rounded-2xl bg-surface-subtle border border-border space-y-1">
              <span className="text-[11px] text-text-tertiary block">
                {isVi ? 'Số lượng câu hỏi' : 'Questions'}
              </span>
              <span className="font-bold text-text-primary flex items-center gap-1.5">
                <HelpCircle size={13} className="text-primary" />
                {totalQuestions} {isVi ? 'câu hỏi' : 'questions'}
              </span>
            </div>
          )}

          <div className="p-3 rounded-2xl bg-surface-subtle border border-border space-y-1 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-text-tertiary block">
              {isVi ? 'Cấu trúc kỹ năng' : 'Skills'}
            </span>
            <span className="font-bold text-text-primary leading-snug block">
              {skillsText ||
                (is4Skills
                  ? isVi
                    ? '4 Kỹ năng'
                    : '4 Skills'
                  : isVi
                    ? '2 Kỹ năng'
                    : '2 Skills')}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2 text-[11.5px] text-amber-900 dark:text-amber-200">
          <div className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
            <AlertTriangle size={14} />
            <span>
              {isVi ? 'Lưu ý quan trọng trước khi làm bài:' : 'Important notes before starting:'}
            </span>
          </div>
          <ul className="space-y-1 list-disc list-inside leading-relaxed text-text-secondary">
            <li>
              {isVi
                ? 'Đồng hồ đếm ngược sẽ bắt đầu chạy ngay khi bạn nhấn nút bên dưới.'
                : 'The countdown timer starts immediately once you click the button below.'}
            </li>
            <li>
              {isVi
                ? 'Hãy chuẩn bị tai nghe và micro hoạt động tốt đối với phần thi Nghe & Nói.'
                : 'Make sure your headphones and microphone work properly for Listening & Speaking.'}
            </li>
            <li>
              {isVi
                ? 'Rời trang hoặc tải lại (F5) sẽ tự động nộp bài với các đáp án đã chọn; câu chưa làm được tính là bỏ trống.'
                : 'Leaving or refreshing the page (F5) automatically submits your selected answers; unanswered questions remain blank.'}
            </li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={isLoading}
            onClick={onCancel}
            className="rounded-xl px-4 text-xs font-bold cursor-pointer"
          >
            {isVi ? 'Để sau / Xem lại' : 'Later / Review'}
          </Button>
          <Button
            type="button"
            disabled={isLoading}
            onClick={onConfirmStart}
            className="rounded-xl bg-primary text-white hover:bg-primary-hover px-5 text-xs font-bold cursor-pointer shadow-md shadow-primary/20"
          >
            {isLoading ? (
              <span className="flex items-center gap-1.5">
                <Loader2 size={14} className="animate-spin" />
                {isVi ? 'Đang vào bài...' : 'Starting...'}
              </span>
            ) : isVi ? (
              'Tôi đã sẵn sàng - Bắt đầu làm bài'
            ) : (
              "I'm ready — Start exam"
            )}
          </Button>
        </div>
      </div>
    </ViewportOverlay>
  )
}

export interface TestRunnerExitConfirmModalProps {
  isOpen: boolean
  isSaving?: boolean
  answeredCount?: number
  onCancel: () => void
  onConfirmExit: () => void
}

export function TestRunnerExitConfirmModal({
  isOpen,
  isSaving = false,
  answeredCount,
  onCancel,
  onConfirmExit,
}: TestRunnerExitConfirmModalProps) {
  const { isVietnamese: isVi } = useLanguage()
  if (!isOpen) return null

  const hasAnswered = answeredCount === undefined || answeredCount > 0

  return (
    <ViewportOverlay
      style={{ zIndex: 10000 }}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl bg-surface border border-border shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-text-primary">
              {isVi ? 'Xác nhận rời khỏi bài thi' : 'Confirm exit exam'}
            </h3>
            <p className="text-xs text-text-secondary">
              {hasAnswered
                ? isVi
                  ? 'Tự động nộp bài và lưu vào lịch sử'
                  : 'Auto-submit and save to history'
                : isVi
                  ? 'Thoát phiên làm bài hiện tại'
                  : 'Leave current exam session'}
            </p>
          </div>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          {hasAnswered
            ? answeredCount !== undefined
              ? isVi
                ? `Bạn đã trả lời ${answeredCount} câu hỏi. Khi thoát, hệ thống sẽ tự động nộp bài và lưu kết quả vào Lịch sử bài kiểm tra. Các câu chưa làm sẽ không có điểm.`
                : `You have answered ${answeredCount} questions. Exiting will automatically submit your answers and save the result to Exam History. Unanswered questions receive 0 points.`
              : isVi
                ? 'Hệ thống sẽ tự động nộp bài và lưu lại kết quả những câu bạn đã làm vào Lịch sử bài kiểm tra. Các câu hỏi chưa làm sẽ mặc định được tính là trả lời sai.'
                : 'Your answered questions will be automatically submitted and saved to Exam History. Unanswered questions will be marked incorrect.'
            : isVi
              ? 'Bạn chưa trả lời câu hỏi nào. Bạn có chắc chắn muốn rời khỏi bài thi này không?'
              : 'You have not answered any questions yet. Are you sure you want to leave this exam?'}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={onCancel}
            className="rounded-xl px-4 text-xs font-bold cursor-pointer"
          >
            {isVi ? 'Tiếp tục làm bài' : 'Continue exam'}
          </Button>
          <Button
            type="button"
            disabled={isSaving}
            onClick={onConfirmExit}
            className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 text-xs font-bold cursor-pointer shadow-md shadow-rose-600/20"
          >
            {isSaving ? (
              <span className="flex items-center gap-1.5">
                <Loader2 size={14} className="animate-spin" />
                {isVi ? 'Đang nộp & thoát...' : 'Submitting & exiting...'}
              </span>
            ) : hasAnswered ? (
              isVi ? (
                'Nộp bài & Thoát'
              ) : (
                'Submit & Exit'
              )
            ) : isVi ? (
              'Rời khỏi bài thi'
            ) : (
              'Leave exam'
            )}
          </Button>
        </div>
      </div>
    </ViewportOverlay>
  )
}

export interface TestRunnerSubmitConfirmModalProps {
  isOpen: boolean
  totalQuestions: number
  answeredCount: number
  unansweredCount: number
  timeLeftFormatted: string
  isSaving: boolean
  onCancel: () => void
  onConfirmSubmit: () => void
}

export function TestRunnerSubmitConfirmModal({
  isOpen,
  totalQuestions,
  answeredCount,
  unansweredCount,
  timeLeftFormatted,
  isSaving,
  onCancel,
  onConfirmSubmit,
}: TestRunnerSubmitConfirmModalProps) {
  const { isVietnamese: isVi } = useLanguage()
  if (!isOpen) return null

  return (
    <ViewportOverlay
      style={{ zIndex: 10000 }}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl bg-surface border border-border shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0">
            <Send size={22} />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-text-primary">
              {isVi ? 'Xác nhận nộp bài thi' : 'Confirm exam submission'}
            </h3>
            <p className="text-xs text-text-secondary">
              {isVi ? 'Kiểm tra lại trước khi gửi kết quả' : 'Review before submitting your answers'}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-subtle/80 border border-border space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {isVi ? 'Tổng số câu hỏi:' : 'Total questions:'}
            </span>
            <span className="font-bold text-text-primary">
              {totalQuestions} {isVi ? 'câu' : 'questions'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {isVi ? 'Số câu đã trả lời:' : 'Answered:'}
            </span>
            <span className="font-bold text-primary">
              {answeredCount} {isVi ? 'câu' : 'questions'}
            </span>
          </div>
          {unansweredCount > 0 && (
            <div className="flex justify-between text-rose-600 dark:text-rose-400 font-bold">
              <span>
                {isVi ? 'Số câu chưa làm (tính là sai):' : 'Unanswered (marked incorrect):'}
              </span>
              <span>
                {unansweredCount} {isVi ? 'câu' : 'questions'}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-text-secondary">
              {isVi ? 'Thời gian còn lại:' : 'Time remaining:'}
            </span>
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
              {timeLeftFormatted}
            </span>
          </div>
        </div>

        {unansweredCount > 0 && (
          <p className="text-[11.5px] text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 p-3 rounded-xl leading-relaxed">
            {isVi ? (
              <>
                ⚠️ Bạn vẫn còn <strong>{unansweredCount} câu</strong> chưa làm. Nếu nộp bài ngay bây giờ, các câu chưa làm sẽ bị tính là sai (0 điểm).
              </>
            ) : (
              <>
                ⚠️ You still have <strong>{unansweredCount} unanswered</strong> questions. Submitting now will mark them incorrect (0 points).
              </>
            )}
          </p>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="rounded-xl px-4 text-xs font-bold cursor-pointer"
          >
            {isVi ? 'Kiểm tra lại' : 'Review again'}
          </Button>
          <Button
            type="button"
            disabled={isSaving}
            onClick={onConfirmSubmit}
            className="rounded-xl bg-primary text-white hover:bg-primary-hover px-5 text-xs font-bold cursor-pointer shadow-md shadow-primary/20"
          >
            {isSaving ? (
              <>
                <Loader2 size={14} className="animate-spin mr-1.5" />
                <span>{isVi ? 'Đang nộp...' : 'Submitting...'}</span>
              </>
            ) : (
              <span>{isVi ? 'Nộp bài ngay' : 'Submit now'}</span>
            )}
          </Button>
        </div>
      </div>
    </ViewportOverlay>
  )
}
