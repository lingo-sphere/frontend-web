import { PracticeKeyboard } from '@/features/practice/components/practice.keyboard'
import { useWritingReviewDraft } from '@/features/practice/hooks/use.writing.review.draft'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useWritingReviewSession, writingSrsKey } from '@/features/practice/hooks/use.writing.srs'
import { writingSrsService } from '@/features/practice/services/writing-srs.service'
import { useMutation, useQueryClient } from '@tanstack/react-query'
// Component giao diện React WritingWorkspace cho học viên
import { useState, useEffect, useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Save, Send, AlertCircle, Lightbulb, ZoomIn, X } from 'lucide-react'
import { Button } from '@/components/button'
import type { WritingExercise } from '@/features/practice/types/writing'
import { resolveMediaUrlAsync } from '@/utils/media.utils'
import { toast } from '@/store/toast.store'
import { WritingTimer } from '@/features/practice/components/writing.timer'
import { useWritingPracticeClock } from '@/features/practice/hooks/use.writing.practice.clock'
import { resolveWritingPromptBlocks } from '@/features/practice/lib/writing-prompt-display'
import { WritingHintsAccordion } from '@/features/practice/components/writing.hints.accordion'
import { PracticeExitConfirmModal } from '@/features/practice/components/practice.exit-confirm.modal'
import { AiGradingModal } from '@/features/practice/components/ai.grading.modal'
import { ViewportOverlay } from '@/components/viewport.overlay'
import { runBypassingNavigationGuard, useNavigationGuard } from '@/lib/navigation.guard'

interface WritingWorkspaceProps {
  attemptId?: string
  reviewSessionId?: string
  exercise: WritingExercise
  initialContent?: string
  versionNumber?: number
  timeLimitSeconds?: number
  onBack: () => void
  onBackgroundExit?: () => void
  onSaveDraft: (content: string, wordCount: number) => void
  onSubmit: (content: string, wordCount: number, writingTimeSeconds: number) => Promise<boolean> | boolean
}

export function WritingWorkspace({
  attemptId,
  reviewSessionId,
  exercise,
  initialContent = '',
  versionNumber = 1,
  timeLimitSeconds = 10 * 60,
  onBack,
  onBackgroundExit,
  onSaveDraft,
  onSubmit,
}: WritingWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const review = useWritingReviewSession(reviewSessionId)
  const queryClient = useQueryClient()
  const hint = useMutation({ mutationFn: () => writingSrsService.hint(reviewSessionId!), onSuccess: () => queryClient.invalidateQueries({ queryKey: writingSrsKey }) })
  const reviewReady = !reviewSessionId || (!!review.data && review.data.can_submit && !review.data.submission_id && review.data.exercise_id === exercise.id && new Date(review.data.expires_at).getTime() > Date.now() && !hint.isPending && !review.isFetching)

  const draftOwner = useAuthStore(state => state.user?.user_id)
  const clock = useWritingPracticeClock(draftOwner ? `writing-clock:${draftOwner}:${reviewSessionId || attemptId || 'practice'}:${exercise.id}` : null)
  const reviewDraft = useWritingReviewDraft(draftOwner ? `writing-review-draft:${draftOwner}:${reviewSessionId || (attemptId ? `attempt:${attemptId}` : 'practice')}:${exercise.id}` : null)
  const [editedContent, setContent] = useState<string | undefined>(initialContent || undefined)
  const content = editedContent ?? reviewDraft.content ?? ''
  const [isSaving, setIsSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [imageUrl, setImageUrl] = useState<string>('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submitFailed, setSubmitFailed] = useState(false)
  const submitLock = useRef(false)
  const elapsedSeconds = useRef(0)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false)

  useEffect(() => {
    let isMounted = true
    const mediaId = exercise.prompt_image_id || exercise.media_id
    if (!mediaId) {
      setImageUrl('')
      return
    }

    resolveMediaUrlAsync(mediaId)
      .then((url) => {
        if (isMounted) setImageUrl(url)
      })
      .catch((err) => {
        console.error('[WritingWorkspace] Error resolving media:', err)
      })

    return () => {
      isMounted = false
    }
  }, [exercise.prompt_image_id, exercise.media_id])

  const submit = useCallback(async () => {
    if (submitLock.current || !content.trim() || !reviewReady || !clock.ready || clock.confirmed) return
    if (!reviewDraft.save(content)) return
    clock.save(elapsedSeconds.current, true)
    submitLock.current = true; setIsSubmitted(true); setSubmitFailed(false)
    try {
      const success = await onSubmit(content, content.trim().split(/\s+/).length, elapsedSeconds.current)
      if (!success) setSubmitFailed(true)
      else { clock.save(elapsedSeconds.current, true, true); reviewDraft.clear() }
    }
    catch { setSubmitFailed(true) }
    finally { submitLock.current = false; setIsSubmitted(false) }
  }, [content, onSubmit, reviewReady, reviewDraft.clear, reviewDraft.save, clock.ready, clock.save, clock.confirmed])

  const GLOBAL_MAX_WRITING_WORDS = 1000
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0
  const recommendedMaxWords = exercise.max_words || Infinity
  const isOverGlobalMax = wordCount > GLOBAL_MAX_WRITING_WORDS
  const isOverRecommendedMax = recommendedMaxWords !== Infinity && wordCount > recommendedMaxWords
  const isWordCountValid = !isOverGlobalMax

  const handleSaveDraft = useCallback(() => {
    if (!reviewDraft.save(content)) { toast.error(isVietnamese ? 'Không lưu được bản nháp trên thiết bị. Hãy giữ trang này mở.' : 'Unable to save a device draft. Keep this page open.'); return }
    setIsSaving(true)
    onSaveDraft(content, wordCount)
    setTimeout(() => {
      setIsSaving(false)
      setLastSaved(new Date())
    }, 500)
  }, [content, wordCount, onSaveDraft, reviewSessionId, reviewDraft.save, isVietnamese])

  const handleSubmit = () => {
    if (isSubmitted) return

    if (isOverGlobalMax) {
      toast.warning(
        isVietnamese
          ? `Bài viết vượt quá giới hạn chung ${GLOBAL_MAX_WRITING_WORDS} từ. Hiện tại: ${wordCount} từ. Vui lòng rút ngắn bài viết.`
          : `Writing exceeds the ${GLOBAL_MAX_WRITING_WORDS}-word limit. Current: ${wordCount} words. Please shorten your writing.`,
        isVietnamese ? 'Giới hạn số từ' : 'Word limit'
      )
      return
    }
    void submit()
  }

  useEffect(() => {
    if (content && content !== initialContent) {
      const timer = setTimeout(() => handleSaveDraft(), 30000)
      return () => clearTimeout(timer)
    }
  }, [content])

  const pendingNavigationRef = useRef<(() => void) | null>(null)

  useNavigationGuard({
    active: !isSubmitted && !clock.confirmed,
    beforeUnload: true,
    onAttemptLeave: (proceed) => {
      pendingNavigationRef.current = proceed
      if (content && content !== initialContent) {
        handleSaveDraft()
      }
      setShowExitConfirm(true)
    },
  })

  const handleInitiateExit = () => {
    if (isSubmitted) return
    pendingNavigationRef.current = null
    // Tự động lưu nháp để không mất bài
    if (content && content !== initialContent) {
      handleSaveDraft()
    }
    setShowExitConfirm(true)
  }

  const handleResume = () => {
    pendingNavigationRef.current = null
    setShowExitConfirm(false)
  }

  const handleConfirmExit = () => {
    setShowExitConfirm(false)
    const proceed = pendingNavigationRef.current
    pendingNavigationRef.current = null
    if (proceed) {
      proceed()
    } else {
      runBypassingNavigationGuard(onBack)
    }
  }

  return (
    <PracticeKeyboard as="main" features={['save','submit']} className="flex h-[calc(100vh-4rem)] flex-col">
      <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-md shadow-xs">
        <div className="flex items-center gap-4">
          <button data-practice-action="exit" onClick={handleInitiateExit} className="flex items-center gap-2 text-[14px] text-text-secondary hover:text-primary cursor-pointer">
            <ArrowLeft size={18} />
            {isVietnamese ? 'Quay lại' : 'Back'}
          </button>
          <div className="h-6 w-px bg-border" />
          <div>
            <h1 className="text-[16px] font-semibold text-text-primary">
              {isVietnamese && exercise.title_vi ? exercise.title_vi : exercise.title}
            </h1>
            <p className="text-[12px] text-text-tertiary">
              {isVietnamese && exercise.title_vi && (
                <span className="mr-2 text-text-secondary">{exercise.title} •</span>
              )}
              Version {versionNumber} • {exercise.cefr_level}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {clock.ready && <WritingTimer
            totalSeconds={0}
            initialElapsedSeconds={clock.elapsed}
            onElapsedChange={value => { elapsedSeconds.current = value; clock.save(value, clock.submitted || submitLock.current) }}
            isPaused={showExitConfirm || isSubmitted || clock.submitted || submitFailed}
            mode="countup"
          />}
          <Button variant="outline" size="sm" data-practice-action="save" onClick={handleSaveDraft} disabled={isSaving || !content || isSubmitted}>
            <Save size={16} className="mr-2" />
            {isSaving ? (isVietnamese ? 'Đang lưu...' : 'Saving...') : (isVietnamese ? 'Lưu nháp' : 'Save draft')}
          </Button>
          <Button size="sm" className="bg-primary hover:bg-primary-hover" data-practice-action="submit" onClick={handleSubmit} disabled={!wordCount || !isWordCountValid || isSubmitted || !reviewReady || !clock.ready || clock.confirmed}>
            <Send size={16} className="mr-2" />
            {isSubmitted ? (isVietnamese ? 'Đang chấm bài…' : 'Grading…') : (isVietnamese ? 'Nộp bài' : 'Submit')}
          </Button>
        </div>
      </header>

      {reviewSessionId && <aside aria-label={isVietnamese ? 'Mục tiêu lượt ôn Writing' : 'Writing review targets'} className="space-y-2 border-b border-primary/20 bg-primary/5 p-4 text-sm">
        {review.isLoading ? <p>{isVietnamese ? 'Đang tải mục tiêu ôn…' : 'Loading review targets…'}</p> : review.isError ? <div role="alert"><p>{review.error.message}</p><Button variant="outline" onClick={() => review.refetch()}>{isVietnamese ? 'Thử lại' : 'Retry'}</Button></div> : review.data && <>
          <p className="font-semibold">{review.data.mode === 'REWRITE' ? (isVietnamese ? 'Sửa lại bài gốc · chưa xác nhận vận dụng độc lập' : 'Original task revision · not independent transfer') : (isVietnamese ? 'Vận dụng mục tiêu trong bài khác' : 'Apply the target in another task')}</p>
          <ul className="list-disc pl-5">{review.data.targets.map(target => <li key={target.id}>{isVietnamese ? target.label : target.label_en}</li>)}</ul>
          {!review.data.can_submit && !review.data.submission_id && <p role="alert">{isVietnamese ? 'Mục tiêu đang tạm dừng hoặc không còn khả dụng. Hãy quay lại sổ tay để chọn lượt ôn mới.' : 'The target is paused or unavailable. Return to your notebook to start another review.'}</p>}
          {review.data.submission_id && <a className="inline-block underline text-primary" href={`/writing/result/${review.data.submission_id}`}>{isVietnamese ? 'Mở kết quả lượt ôn đã lưu' : 'Open the saved review result'}</a>}
          {review.data.submission_id ? <p role="alert">{isVietnamese ? 'Lượt ôn đã được nộp. Xem kết quả trong lịch sử; hãy bắt đầu lượt mới nếu muốn viết tiếp.' : 'This review has already been submitted. Open your history or start a new review.'}</p> : <Button variant="outline" disabled={isSubmitted || hint.isPending || review.data.assisted || !review.data.can_submit} onClick={() => hint.mutate()}>{hint.isPending ? (isVietnamese ? 'Đang mở gợi ý…' : 'Opening hint…') : review.data.assisted ? (isVietnamese ? 'Đã dùng gợi ý trong lượt ôn' : 'Hint used in this review') : (isVietnamese ? 'Xem gợi ý · ghi nhận có hỗ trợ' : 'Show hint · recorded as assisted')}</Button>}
          {review.data.assisted && review.data.targets.map(target => <div key={target.id} className="rounded-lg bg-surface p-3"><p>{target.original} {target.corrected && `→ ${target.corrected}`}</p><p className="mt-1 text-text-secondary">{target.explanation}</p></div>)}
        </>}
        <p className="text-xs text-text-secondary">{isVietnamese ? 'Bản nháp lượt ôn được lưu trên thiết bị này theo tài khoản.' : 'This review draft is saved on this device for your account.'}</p>
        {reviewDraft.storageFailed && <p role="alert" className="text-red-700">{isVietnamese ? 'Chưa lưu được bản nháp trên thiết bị. Nội dung vẫn ở màn hình; hãy giữ trang mở.' : 'The device draft could not be saved. Your text is still on screen; keep this page open.'}</p>}
        {hint.isError && <p role="alert" className="text-red-700">{hint.error.message}</p>}
      </aside>}
      {(submitFailed || clock.submitted) && !isSubmitted && <p role="alert" className="border-b border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{clock.confirmed ? (isVietnamese ? 'Bài đã được gửi chấm. Đồng hồ đã dừng; bạn có thể xem trạng thái và kết quả trong Lịch sử.' : 'Your writing was submitted. The timer is stopped; view its status and result in History.') : (isVietnamese ? 'Chưa xác nhận lưu bài. Nội dung và thời gian được giữ nguyên; bạn có thể bấm Nộp bài để thử lại.' : 'Submission could not be confirmed. Your writing and time are preserved; press Submit to retry.')}</p>}
      <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <div className="w-full shrink-0 lg:w-1/2 lg:shrink lg:overflow-y-auto lg:border-r border-border bg-surface p-6">
          <div className="space-y-6">
            {imageUrl && (
              <>
                <section className="relative group overflow-hidden rounded-xl border border-border shadow-xs bg-surface-subtle flex items-center justify-center">
                  <img
                    src={imageUrl}
                    alt={exercise.title}
                    className="w-full h-auto max-h-[460px] object-contain rounded-xl cursor-zoom-in transition-transform duration-200 group-hover:scale-[1.01]"
                    loading="lazy"
                    onClick={() => setIsImagePreviewOpen(true)}
                  />
                  <button
                    type="button"
                    onClick={() => setIsImagePreviewOpen(true)}
                    className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity backdrop-blur-xs group-hover:opacity-100 hover:bg-black/80"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>{isVietnamese ? 'Xem ảnh lớn' : 'Zoom'}</span>
                  </button>
                </section>

                {isImagePreviewOpen && (
                  <ViewportOverlay
                    role="dialog" aria-modal="true" aria-label={isVietnamese ? "Xem ảnh đề bài" : "Task image"} className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150"
                    onClick={() => setIsImagePreviewOpen(false)}
                  >
                    <button
                      type="button"
                      data-practice-dismiss aria-label={isVietnamese ? "Đóng ảnh" : "Close image"} onClick={() => setIsImagePreviewOpen(false)}
                      className="absolute top-4 right-4 rounded-full bg-white/20 p-2 text-white transition-colors hover:bg-white/40"
                    >
                      <X className="h-6 w-6" />
                    </button>
                    <img
                      src={imageUrl}
                      alt={exercise.title}
                      className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </ViewportOverlay>
                )}
              </>
            )}

            <section>
              <h2 className="mb-3 text-[14px] font-semibold uppercase text-text-tertiary">
                {isVietnamese ? 'Yêu cầu' : 'Requirements'}
              </h2>
              <p className="text-[15px] text-text-primary">
                {isVietnamese
                  ? exercise.instruction_vi || exercise.instructions || exercise.description_vi || exercise.description
                  : exercise.instruction_en || exercise.description || exercise.instructions}
              </p>
            </section>

            {(() => {
              const { sourceText, sourceTextVi, promptEn, promptVi } = resolveWritingPromptBlocks(exercise)
              return (
                <>
                  {sourceText && (
                    <section className="mb-6 rounded-lg bg-surface-subtle p-4">
                      <h2 className="mb-2 text-[13px] font-semibold uppercase text-text-tertiary">
                        {exercise.exercise_type === 'WRITE_EMAIL'
                          ? isVietnamese
                            ? 'Email nguồn'
                            : 'Original email'
                          : isVietnamese
                          ? 'Văn bản nguồn'
                          : 'Source text'}
                      </h2>
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-text-primary">{sourceText}</p>
                      {isVietnamese && sourceTextVi && (
                        <p className="mt-2 whitespace-pre-wrap text-[14px] italic text-text-secondary">{sourceTextVi}</p>
                      )}
                    </section>
                  )}

                  {promptEn && (
                    <section>
                      <h2 className="mb-2.5 text-[13px] font-semibold uppercase tracking-wider text-text-tertiary">
                        {isVietnamese ? 'Đề bài' : 'Prompt'}
                      </h2>
                      <div className="rounded-xl border border-border/70 bg-surface-subtle/70 p-4">
                        <p className="whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-text-primary">
                          {promptEn}
                        </p>
                        {promptVi && (
                          <p className="mt-3 border-t border-border/60 pt-3 whitespace-pre-wrap text-[13px] leading-relaxed text-text-secondary">
                            {promptVi}
                          </p>
                        )}
                      </div>
                    </section>
                  )}
                </>
              )
            })()}

            {(exercise.min_words || exercise.max_words || !!exercise.task_requirements?.length) && (
              <section>
                <h2 className="mb-3 text-[14px] font-semibold uppercase text-text-tertiary">
                  {isVietnamese ? 'Yêu cầu cụ thể' : 'Specific requirements'}
                </h2>
                <ul className="space-y-2">
                  {exercise.min_words && (
                    <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">✓</span>
                      {isVietnamese ? 'Tối thiểu' : 'Min'} {exercise.min_words} {isVietnamese ? 'từ' : 'words'}
                    </li>
                  )}
                  {exercise.max_words && (
                    <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">✓</span>
                      {isVietnamese ? 'Tối đa' : 'Max'} {exercise.max_words} {isVietnamese ? 'từ' : 'words'}
                    </li>
                  )}
                  {exercise.task_requirements?.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-[14px] text-text-secondary">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">✓</span>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {exercise.keywords && exercise.keywords.filter(k => k && k.trim()).length > 0 && (
              <section>
                <h2 className="mb-3 text-[14px] font-semibold uppercase text-text-tertiary">
                  {isVietnamese ? 'Từ khóa cần có' : 'Required keywords'}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {exercise.keywords.filter(k => k && k.trim()).map((keyword, index) => (
                    <span key={index} className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-[13px] font-medium text-primary">{keyword}</span>
                  ))}
                </div>
              </section>
            )}

            <WritingHintsAccordion exercise={exercise} vi={isVietnamese} />
          </div>
        </div>

        <div className="flex min-h-[450px] w-full shrink-0 flex-col lg:w-1/2 lg:shrink bg-surface-subtle/50">
          <div className="mb-4 border-b border-border bg-surface px-6 py-4">
            <h2 className="text-[14px] font-semibold text-text-primary">
              {isVietnamese ? 'Bài viết của bạn' : 'Your writing'}
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto px-6">
            <textarea
              value={content}
              disabled={isSubmitted || clock.confirmed}
              onChange={(e) => {
                setContent(e.target.value); reviewDraft.save(e.target.value)
                if (clock.submitted) { clock.save(elapsedSeconds.current, false); setSubmitFailed(false) }
              }}
              placeholder={isVietnamese ? 'Bắt đầu viết bài của bạn ở đây...' : 'Start writing your response here...'}
              className="h-full w-full resize-none rounded-lg border border-border bg-surface p-4 text-[15px] leading-relaxed text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-none"
              style={{ minHeight: '300px' }}
            />
          </div>

          <div className="border-t border-border bg-surface px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] text-text-secondary">{isVietnamese ? 'Số từ:' : 'Words:'}</span>
                  <span className={`font-semibold ${isOverGlobalMax ? 'text-red-500' : isOverRecommendedMax ? 'text-amber-600' : 'text-primary'}`}>{wordCount}</span>
                  <span className="text-[13px] text-text-tertiary">
                    / {GLOBAL_MAX_WRITING_WORDS} {isVietnamese ? 'từ' : 'words'}
                    {recommendedMaxWords !== Infinity ? ` (${isVietnamese ? 'gợi ý ≤' : 'target ≤'} ${recommendedMaxWords})` : ''}
                  </span>
                </div>
                {isOverGlobalMax && wordCount > 0 && (
                  <span className="flex items-center gap-1 text-[12px] text-red-500">
                    <AlertCircle size={14} />
                    {isVietnamese ? 'Vượt giới hạn tối đa' : 'Exceeds max limit'} {wordCount - GLOBAL_MAX_WRITING_WORDS} {isVietnamese ? 'từ' : 'words'}
                  </span>
                )}
                {!isOverGlobalMax && isOverRecommendedMax && wordCount > 0 && (
                  <span className="flex items-center gap-1 text-[12px] text-amber-600">
                    <AlertCircle size={14} />
                    {isVietnamese
                      ? `Vượt mức gợi ý ${recommendedMaxWords} từ (vẫn có thể nộp bài)`
                      : `Over target ${recommendedMaxWords} words (still submittable)`}
                  </span>
                )}
              </div>
            </div>

            {lastSaved && (
              <p className="mt-2 text-[11px] text-text-tertiary">
                {isVietnamese ? 'Đã lưu lúc' : 'Saved at'} {lastSaved.toLocaleTimeString(isVietnamese ? 'vi-VN' : 'en-US')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Modal khóa thao tác khi AI đang chấm điểm */}
      <AiGradingModal
        isOpen={isSubmitted}
        isVietnamese={isVietnamese}
        skill="WRITING"
        onBackgroundExit={onBackgroundExit ?? onBack}
      />

      {/* Hộp thoại xác nhận tạm dừng & thoát phiên */}
      <PracticeExitConfirmModal
        isOpen={showExitConfirm}
        onClose={handleResume}
        onConfirmExit={handleConfirmExit}
        title={isVietnamese ? 'Tạm dừng bài viết?' : 'Pause Writing Session?'}
        description={
          isVietnamese
            ? 'Đồng hồ đếm thời gian đang được tạm ngưng. Bạn có chắc muốn rời bài viết này?'
            : 'Writing timer is paused. Are you sure you want to leave this writing session?'
        }
        savedNotice={
          isVietnamese
            ? 'Bản nháp bài viết được tự động lưu tạm trên thiết bị này để bạn quay lại viết tiếp.'
            : 'Your writing draft is automatically saved locally on this device so you can continue later.'
        }
        confirmText={isVietnamese ? 'Lưu nháp & Thoát' : 'Save Draft & Exit'}
      />
    </PracticeKeyboard>
  )
}
