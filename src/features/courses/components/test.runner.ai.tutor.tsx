// Hiển thị phân tích lỗi sai và lời khuyên định hướng học tập từ gia sư trí tuệ nhân tạo.

'use client'

import {
  Bot,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Loader2,
  Target,
  XCircle,
  CheckCircle,
  BookmarkCheck,
} from 'lucide-react'
import { Button } from '@/components/button'
import type { WrongQuestionItem, AiExplanationsData } from '@/features/courses/types/test.runner.types'
import { tUi } from '@/i18n/ui.text'

interface TestRunnerAiTutorProps {
  wrongQuestionsList: WrongQuestionItem[]
  isLoadingAi: boolean
  showAiDetails: boolean
  aiExplanations: AiExplanationsData | null
  onExplainMistakes: () => void
  onToggleAiDetails: () => void
  onDrillTopic?: (topic: string) => void
  onPracticeTopic?: (item: WrongQuestionItem) => void
  onOpenMistakeVault?: () => void
}

export function TestRunnerAiTutor({
  wrongQuestionsList,
  isLoadingAi,
  showAiDetails,
  aiExplanations,
  onExplainMistakes,
  onToggleAiDetails,
  onDrillTopic,
  onPracticeTopic,
  onOpenMistakeVault,
}: TestRunnerAiTutorProps) {
  if (wrongQuestionsList.length === 0) return null

  return (
    <div className="p-4 rounded-2xl bg-purple-50/90 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60 space-y-3">
      <div className="flex items-center justify-between p-2.5 rounded-xl bg-purple-100/70 dark:bg-purple-900/40 border border-purple-300/60 dark:border-purple-800/50 text-xs text-purple-950 dark:text-purple-200">
        <div className="flex items-center gap-2 font-medium">
          <BookmarkCheck size={15} className="text-purple-600 dark:text-purple-400 shrink-0" />
          <span>
            {tUi('Các câu sai đã được lưu vào')} <strong>{tUi('Sổ tay lỗi sai & Luyện tập ngắt quãng (SRS)')}</strong>.
          </span>
        </div>
        {onOpenMistakeVault && (
          <button
            type="button"
            onClick={onOpenMistakeVault}
            className="text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer ml-2 shrink-0"
          >
            {tUi('Mở Sổ tay câu sai →')}
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-purple-600 text-white shadow-xs">
            <Bot size={18} />
          </div>
          <div>
            <h5 className="text-xs font-bold text-purple-950 dark:text-purple-200 flex items-center gap-2">
              <span>{tUi('Gia sư AI: Giải thích lỗi sai & Hướng dẫn học tập')}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-200/80 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 font-semibold">
                {wrongQuestionsList.length} {tUi('câu chưa đúng')}
              </span>
              {!isLoadingAi && (aiExplanations?.cached_count ?? 0) > 0 && (
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-semibold"
                  title={tUi('Lời giải thích đã có sẵn từ trước nên hiển thị ngay, không cần gọi AI')}
                >
                  ⚡ {aiExplanations?.cached_count} {tUi('câu có sẵn')}
                </span>
              )}
            </h5>
            <p className="text-[11px] text-purple-700 dark:text-purple-300 mt-0.5">
              {isLoadingAi
                ? tUi('Đang phân tích nguyên nhân sai và đề xuất nội dung bạn nên chú trọng học thêm...')
                : aiExplanations?.summary ||
                  tUi('Hệ thống đã phân tích chi tiết lỗi sai và chủ điểm kiến thức cần ôn tập.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={onExplainMistakes}
            disabled={isLoadingAi}
            variant="outline"
            size="sm"
            className="rounded-xl border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 text-xs font-semibold cursor-pointer h-8 px-2.5"
            title={tUi('Phân tích lại bằng AI')}
          >
            <RotateCcw size={12} className={isLoadingAi ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">{tUi('Phân tích lại')}</span>
          </Button>
          {aiExplanations && (
            <Button
              onClick={onToggleAiDetails}
              variant="ghost"
              size="sm"
              className="rounded-xl text-purple-700 dark:text-purple-300 text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer h-8 px-2.5"
            >
              <span>{showAiDetails ? tUi('Thu gọn') : tUi('Xem toàn bộ')}</span>
              {showAiDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </Button>
          )}
        </div>
      </div>

      {isLoadingAi && !aiExplanations && (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-purple-200/60 text-xs text-purple-800 dark:text-purple-300 animate-pulse">
          <Loader2
            size={15}
            className="animate-spin text-purple-600 dark:text-purple-400 shrink-0"
          />
          <span>
            {tUi('Gia sư AI đang đối chiếu đáp án, bóc tách nguyên nhân sai và đề xuất các chủ điểm bạn nên chú trọng học thêm...')}
          </span>
        </div>
      )}

      {aiExplanations && (
        <div className="space-y-3 animate-in fade-in duration-200">
          {aiExplanations.overall_advice && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-purple-100/90 to-indigo-100/90 dark:from-purple-900/40 dark:to-indigo-900/40 border border-purple-300/80 dark:border-purple-700/60 text-xs space-y-1.5 shadow-xs">
              <div className="flex items-center gap-1.5 font-bold text-purple-950 dark:text-purple-100">
                <Target size={15} className="text-purple-600 dark:text-purple-400 shrink-0" />
                <span>{tUi('🎯 Nên chú trọng học thêm chỗ nào (Định hướng từ AI):')}</span>
              </div>
              <p className="text-[12px] text-purple-950 dark:text-purple-200 leading-relaxed font-medium pl-5">
                {aiExplanations.overall_advice}
              </p>
            </div>
          )}

          {showAiDetails && (
            <div className="pt-2 border-t border-purple-200/60 dark:border-purple-800/40 space-y-2.5">
              <span className="text-[11px] font-bold text-purple-900 dark:text-purple-300 block uppercase tracking-wider">
                {tUi('Danh sách chi tiết các câu sai & Chủ điểm kiến thức:')}
              </span>
              {aiExplanations.explanations.map((item, exIdx) => (
                <div
                  key={exIdx}
                  className="p-3.5 rounded-xl bg-white/95 dark:bg-slate-900/85 border border-purple-200/70 dark:border-purple-800/50 space-y-2 text-xs shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-text-primary">
                    <span className="text-purple-950 dark:text-purple-200">
                      {tUi('Câu')} {item.question_number}: {item.question_text}
                    </span>
                    {item.recommended_topic && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/70 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-700 flex items-center gap-1">
                          <Target size={10} className="text-purple-600 dark:text-purple-400" />
                          <span>{tUi('Chủ điểm:')} {item.recommended_topic}</span>
                        </span>
                        {(onPracticeTopic || onDrillTopic) && (
                          <Button
                            onClick={() => {
                              const wrongObj = wrongQuestionsList.find(
                                (w) => w.question_number === item.question_number
                              ) || {
                                question_number: item.question_number,
                                question_text: item.question_text,
                                user_selected_answer: item.user_selected,
                                correct_answer: item.correct_answer,
                              }
                              if (onPracticeTopic) {
                                onPracticeTopic(wrongObj)
                              } else if (onDrillTopic) {
                                onDrillTopic(item.recommended_topic)
                              }
                            }}
                            size="sm"
                            className="h-6 text-[10px] px-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Target size={10} />
                            <span>{tUi('Luyện đề chủ đề này')}</span>
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-800/50 text-rose-800 dark:text-rose-200 space-y-0.5">
                      <div className="flex items-center gap-1 font-bold text-rose-700 dark:text-rose-300">
                        <XCircle size={12} className="shrink-0" />
                        <span>{tUi('❌ Bạn đã chọn:')} {item.user_selected}</span>
                      </div>
                      <p className="leading-relaxed opacity-95 pl-4">{item.why_wrong}</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/50 text-indigo-800 dark:text-indigo-200 space-y-0.5">
                      <div className="flex items-center gap-1 font-bold text-indigo-700 dark:text-indigo-300">
                        <CheckCircle size={12} className="shrink-0" />
                        <span>{tUi('✅ Đáp án đúng:')} {item.correct_answer}</span>
                      </div>
                      <p className="leading-relaxed opacity-95 pl-4">{item.why_correct}</p>
                    </div>
                  </div>

                  {(item.study_focus || item.recommended_topic) && (
                    <div className="p-2.5 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/60 text-indigo-950 dark:text-indigo-200 text-[11px] leading-relaxed flex items-start gap-1.5">
                      <Target
                        size={12}
                        className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5"
                      />
                      <div>
                        <strong>{tUi('Nên chú trọng học thêm:')} </strong>
                        {item.study_focus ||
                          tUi('Cần ôn lại kỹ chủ điểm "{{v0}}" và luyện tập thêm bài tập liên quan.', { v0: item.recommended_topic })}
                      </div>
                    </div>
                  )}

                  {item.trap_identified && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/50 text-amber-900 dark:text-amber-200 text-[11px] flex items-center gap-1.5">
                      <span className="font-bold">{tUi('⚠️ Bẫy cần tránh:')}</span>
                      <span>{item.trap_identified}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
