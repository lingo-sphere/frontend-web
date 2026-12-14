// Component hiển thị danh sách các bài thi và kiểm tra đã hoàn thành.
'use client'

import {
  Trophy,
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  RotateCcw,
  FileQuestion,
} from 'lucide-react'
import { Card, CardContent } from '@/components/card'
import { Button } from '@/components/button'
import { Badge } from '@/components/badge'
import { useLanguage } from '@/hooks/use.language'
import { UnifiedTestAttempt, ExamHistoryTab } from '@/features/toeic/hooks/use.exam.history'

interface ExamHistoryTableProps {
  filteredList: UnifiedTestAttempt[]
  activeTab: ExamHistoryTab
  onNavigateDetail: (item: UnifiedTestAttempt) => void
  onRetake: (item: UnifiedTestAttempt) => void
  onNavigatePlacement: () => void
  formatDate: (dateStr?: string) => string
  formatDuration: (seconds?: number) => string
}

export function ExamHistoryTable({
  filteredList,
  activeTab,
  onNavigateDetail,
  onRetake,
  onNavigatePlacement,
  formatDate,
  formatDuration,
}: ExamHistoryTableProps) {
  const { isVietnamese: isVi } = useLanguage()

  if (filteredList.length === 0) {
    return (
      <div className="py-16 text-center rounded-2xl border border-dashed border-border bg-surface-subtle/50 space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
          <FileQuestion size={24} />
        </div>
        <h3 className="text-base font-bold text-text-primary">
          {activeTab === 'PLACEMENT'
            ? (isVi ? 'Chưa có bài test đầu vào nào' : 'No placement tests yet')
            : activeTab === 'CHAPTER_TEST'
            ? (isVi ? 'Chưa có bài kiểm tra chương nào' : 'No chapter tests yet')
            : (isVi ? 'Chưa có bài kiểm tra nào' : 'No exam attempts yet')}
        </h3>
        <p className="text-xs text-text-secondary max-w-sm mx-auto">
          {activeTab === 'PLACEMENT'
            ? (isVi
                ? 'Bạn chưa hoàn thành bài test đánh giá năng lực đầu vào. Hãy làm bài test nhanh để hệ thống gợi ý lộ trình phù hợp nhất nhé!'
                : 'You have not completed a placement test yet. Take a quick test so we can recommend the best learning path for you!')
            : (isVi
                ? 'Bạn chưa hoàn thành bài kiểm tra nào trong mục này. Hãy làm bài test đầu vào hoặc bài kiểm tra trong khóa học để ghi nhận kết quả nhé!'
                : 'You have not completed any tests in this category yet. Take a placement test or course quiz to record your results!')}
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Button
            onClick={onNavigatePlacement}
            className="bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            {isVi ? 'Làm bài Test đầu vào ngay' : 'Take Placement Test Now'}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {filteredList.map((item) => {
        const isToeic = item.sourceType === 'TOEIC'
        const isPlacement = item.testType === 'PLACEMENT'
        const isFinal = item.testType === 'final-test'

        let badgeClass = 'bg-indigo-600 text-white'
        let badgeText = isVi ? 'Đề thi TOEIC' : 'TOEIC Exam'

        if (isPlacement) {
          badgeClass = 'bg-sky-600 text-white'
          badgeText = isVi ? 'Test đầu vào' : 'Placement Test'
        } else if (!isToeic) {
          if (isFinal) {
            badgeClass = 'bg-purple-600 text-white'
            badgeText = isVi ? 'Tốt nghiệp Exit Test' : 'Final Exit Test'
          } else {
            badgeClass = 'bg-indigo-600 text-white'
            badgeText = isVi ? 'Kiểm tra chương' : 'Chapter Test'
          }
        }

        return (
          <Card
            key={item.id}
            onClick={() => onNavigateDetail(item)}
            className="dashboard-card group p-5 border-border hover:border-primary/40 hover:shadow-md transition-all cursor-pointer"
          >
            <CardContent className="p-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-2xl bg-surface-subtle border border-border/80 flex items-center justify-center shrink-0 mt-0.5 group-hover:border-primary/30 transition-colors">
                  {isToeic ? (
                    <Trophy size={20} className={isPlacement ? 'text-sky-600' : 'text-primary'} />
                  ) : (
                    <BookOpen size={20} className="text-indigo-600" />
                  )}
                </div>

                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={`${badgeClass} text-[10px] font-bold px-2 py-0.5 rounded-md`}>
                      {badgeText}
                    </Badge>
                    {item.status === 'EXPIRED' && (
                      <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold px-2 py-0.5 rounded-md">
                        {isVi ? 'Hết giờ' : 'Time Up'}
                      </Badge>
                    )}
                    <h3 className="text-sm sm:text-base font-bold text-text-primary group-hover:text-primary transition-colors truncate">
                      {item.title}
                    </h3>
                  </div>

                  {item.subtitle && (
                    <p className="text-xs text-text-secondary font-medium truncate">
                      {item.subtitle}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-[11px] text-text-tertiary flex-wrap pt-0.5">
                    <span className="flex items-center gap-1">
                      <Calendar size={13} />
                      <span>{formatDate(item.submittedAt)}</span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock size={13} />
                      <span>{formatDuration(item.durationSeconds)}</span>
                    </span>
                    <span>•</span>
                    <span>
                      {isVi ? 'Tổng số câu:' : 'Total questions:'} <strong>{item.totalQuestions}</strong>
                    </span>
                  </div>

                  {isToeic &&
                    (item.listeningScore !== undefined ||
                      item.readingScore !== undefined ||
                      item.is4Skills) && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[10.5px] font-bold">
                        <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-indigo-700 dark:text-indigo-300 tabular-nums">
                          LC {item.listeningScore ?? 0}
                        </span>
                        <span className="rounded-md bg-sky-500/10 px-2 py-0.5 text-sky-700 dark:text-sky-300 tabular-nums">
                          RC {item.readingScore ?? 0}
                        </span>
                        {item.is4Skills && (
                          <>
                            <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300 tabular-nums">
                              SP {item.speakingScore ?? 0}
                            </span>
                            <span className="rounded-md bg-purple-500/10 px-2 py-0.5 text-purple-700 dark:text-purple-300 tabular-nums">
                              WR {item.writingScore ?? 0}
                            </span>
                          </>
                        )}
                      </div>
                    )}
                </div>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-5 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-border/60">
                <div className="flex items-center gap-4 text-left">
                  <div>
                    <span className="text-[11px] font-semibold text-text-tertiary block">
                      {isVi ? 'Điểm số' : 'Score'}
                    </span>
                    {item.is4Skills ? (
                      <div className="space-y-0.5 tabular-nums">
                        <div className="text-sm sm:text-base font-black text-primary leading-tight">
                          L&amp;R {item.scoreValue}/990
                        </div>
                        <div className="text-xs font-extrabold text-amber-700 dark:text-amber-300 leading-tight">
                          S&amp;W {item.swTotalScore ?? 0}/400
                        </div>
                      </div>
                    ) : (
                      <div className="text-base sm:text-lg font-black text-primary tabular-nums">
                        {item.scoreDisplay}
                      </div>
                    )}
                  </div>

                  <div className="h-8 w-px bg-border/80" />

                  <div>
                    <span className="text-[11px] font-semibold text-text-tertiary block">
                      {isVi ? 'Kết quả' : 'Result'}
                    </span>
                    <div className="flex items-center gap-1 text-xs font-bold">
                      <span className="text-indigo-600 dark:text-indigo-400 flex items-center gap-0.5">
                        <CheckCircle2 size={13} />
                        {item.correctCount ?? '—'}
                      </span>
                      <span className="text-text-tertiary">/</span>
                      <span className="text-rose-500 flex items-center gap-0.5">
                        <XCircle size={13} />
                        {item.incorrectCount ?? '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onNavigateDetail(item)
                    }}
                    className="bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Eye size={14} />
                    <span>{isVi ? 'Xem chi tiết' : 'View Details'}</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation()
                      onRetake(item)
                    }}
                    className="rounded-xl gap-1.5 text-xs font-semibold cursor-pointer hover:border-primary/40"
                  >
                    <RotateCcw size={14} />
                    <span>
                      {isToeic
                        ? (isVi ? 'Làm lại' : 'Retake')
                        : (isVi ? 'Làm lại bài' : 'Retake Quiz')}
                    </span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
