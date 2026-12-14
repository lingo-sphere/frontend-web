'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/button'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface AiGradingModalProps {
  isOpen: boolean
  isVietnamese?: boolean
  skill?: 'WRITING' | 'SPEAKING'
  progress?: { completed: number; pending: number }
  onBackgroundExit?: () => void
}

export function AiGradingModal({
  isOpen,
  isVietnamese = true,
  skill = 'WRITING',
  onBackgroundExit,
  progress,
}: AiGradingModalProps) {
  const [hidden, setHidden] = useState(false)
  const [showExitOption, setShowExitOption] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setHidden(false)
      setShowExitOption(false)
      return
    }
    const timer = setTimeout(() => setShowExitOption(true), 12000)
    return () => clearTimeout(timer)
  }, [isOpen])

  if (!isOpen || hidden) return null

  const title =
    skill === 'SPEAKING'
      ? isVietnamese
        ? 'AI đang chấm bài nói của bạn…'
        : 'AI is grading your speaking…'
      : isVietnamese
      ? 'AI đang chấm bài viết của bạn…'
      : 'AI is grading your writing…'

  const description =
    skill === 'SPEAKING'
      ? isVietnamese
        ? 'Hệ thống đang phân tích phát âm, độ trôi chảy, từ vựng và mức độ đáp ứng yêu cầu. Kết quả sẽ tự động hiển thị ngay khi hoàn tất.'
        : 'Analyzing pronunciation, fluency, vocabulary, and task fulfillment. Results will open automatically once complete.'
      : isVietnamese
      ? 'Hệ thống đang phân tích ngữ pháp, từ vựng và mức độ đáp ứng yêu cầu đề bài. Kết quả sẽ tự động hiển thị ngay khi hoàn tất.'
      : 'Analyzing grammar, vocabulary, and task fulfillment. Results will open automatically once complete.'

  return (
    <ViewportOverlay
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-grading-modal-title"
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-2xl space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
        <div className="space-y-1.5">
          <h2 id="ai-grading-modal-title" className="text-base font-bold text-text-primary">
            {title}
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
          {isVietnamese
            ? 'Vui lòng chờ trong giây lát, không đóng hoặc thao tác khác trên trang.'
            : 'Please wait a moment and avoid navigating away or editing.'}
        </p>
        {progress && <p role="status" className="text-xs text-text-secondary">{isVietnamese ? `Đã kiểm tra ${progress.completed}/${progress.completed + progress.pending} lượt` : `${progress.completed}/${progress.completed + progress.pending} turns checked`}</p>}
        {showExitOption && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setHidden(true)
              onBackgroundExit?.()
            }}
            className="w-full"
          >
            {onBackgroundExit
              ? isVietnamese
                ? 'Quay về danh sách & tiếp tục học khi chấm nền'
                : 'Back to list & continue while grading in background'
              : isVietnamese
              ? 'Ẩn cửa sổ chờ trong khi hệ thống xử lý'
              : 'Hide while processing in background'}
          </Button>
        )}
      </div>
    </ViewportOverlay>
  )
}
