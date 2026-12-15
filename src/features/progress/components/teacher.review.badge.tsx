import { BadgeCheck } from 'lucide-react'
import { Badge } from '@/components/badge'
import { cn } from '@/lib/utils'
import type { TeacherReviewSummary } from '@/features/progress/types/teacher-review'

export function TeacherReviewBadge({ review, isVietnamese = true }: {
  review?: TeacherReviewSummary | null
  isVietnamese?: boolean
}) {
  if (!review) return null
  const labels: Record<string, string> = isVietnamese
    ? { LISTENING: 'Nghe', READING: 'Đọc', SPEAKING: 'Speaking', WRITING: 'Writing' }
    : { LISTENING: 'Listening', READING: 'Reading', SPEAKING: 'Speaking', WRITING: 'Writing' }
  const skills = review.skills.map(skill => labels[skill]).filter(Boolean).join(', ')
  return (
    <Badge className={cn('inline-flex max-w-full items-center gap-1 border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200')}>
      <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="whitespace-normal">{isVietnamese ? 'Giáo viên đã chấm' : 'Teacher reviewed'}{skills ? ` · ${skills}` : ''}</span>
    </Badge>
  )
}
