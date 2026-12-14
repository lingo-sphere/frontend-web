// Component hiển thị các thẻ KPI thống kê lịch sử làm bài đồng bộ với phong cách thẻ thống kê chuẩn toàn hệ thống.
'use client'

import { Award, CheckCircle2, FileCheck2, Sparkles } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { MistakeStatCards } from '@/features/practice/components/mistake.stat.cards'

interface ExamHistoryKpiProps {
  stats: {
    total: number
    passed: number
    passRate: number
    avgScore: number
    totalCorrect: number
  }
}

export function ExamHistoryKpi({ stats }: ExamHistoryKpiProps) {
  const { isVietnamese: isVi } = useLanguage()

  return (
    <MistakeStatCards
      items={[
        {
          id: 'total-attempts',
          label: isVi ? 'Tổng số lượt làm bài' : 'Total Attempts',
          value: stats.total,
          subtitle: isVi ? 'Lần hoàn thành bài kiểm tra' : 'Completed assessments',
          badge: isVi ? '• Lịch sử' : '• History',
          badgeTone: 'neutral',
          icon: FileCheck2,
          tone: 'indigo',
        },
        {
          id: 'pass-rate',
          label: isVi ? 'Tỷ lệ đạt chuẩn' : 'Pass Rate',
          value: `${stats.passRate}%`,
          subtitle: `${stats.passed} / ${stats.total} ${isVi ? 'bài đạt yêu cầu' : 'tests passed'}`,
          badge:
            stats.passRate >= 70
              ? isVi
                ? '✓ Ổn định'
                : '✓ Strong'
              : stats.total > 0
                ? `${stats.passed}/${stats.total}`
                : '0%',
          badgeTone: stats.passRate >= 70 ? 'positive' : 'accent',
          icon: CheckCircle2,
          tone: 'emerald',
        },
        {
          id: 'total-correct',
          label: isVi ? 'Tổng câu đúng' : 'Total Correct',
          value: stats.totalCorrect,
          subtitle: isVi ? 'Câu trả lời chính xác tích lũy' : 'Accumulated correct answers',
          badge: isVi ? 'Chuẩn xác' : 'Accuracy',
          badgeTone: 'accent',
          icon: Sparkles,
          tone: 'blue',
        },
        {
          id: 'avg-score',
          label: isVi ? 'Mức điểm trung bình' : 'Average Score',
          value: stats.avgScore,
          subtitle: isVi ? 'Điểm trung bình các bài đã chấm' : 'Mean score of graded exams',
          badge: isVi ? 'Hiệu suất' : 'Performance',
          badgeTone: 'accent',
          icon: Award,
          tone: 'amber',
        },
      ]}
    />
  )
}
