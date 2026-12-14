'use client'

import Link from 'next/link'
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Play } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { buildCourseUrl } from '@/features/courses/lib/course.url'
import type { UnifiedCourseCardItem } from '@/features/progress/hooks/use.progress.data'

const progressOf = (course: UnifiedCourseCardItem) => Number.isFinite(course.progress_percentage)
  ? Math.min(100, Math.max(0, Math.round(course.progress_percentage))) : 0

export function GogoContinueCoursesCard({ courses }: { courses: UnifiedCourseCardItem[] }) {
  const { isVietnamese: isVi } = useLanguage()
  const unfinished = courses.filter(course => course.status !== 'COMPLETED' && course.progress_percentage < 100)
    .sort((a, b) => progressOf(b) - progressOf(a))
  const visibleCourses = unfinished.slice(0, 3)
  const allCompleted = courses.length > 0 && unfinished.length === 0

  return (
    <section className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
      <header className="flex items-center justify-between gap-3 border-b border-border/70 p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><BookOpen size={18} /></span>
          <div><h3 className="text-sm font-bold text-text-primary">{isVi ? 'Tiếp tục khóa học' : 'Continue learning'}</h3><p className="mt-0.5 text-[11px] text-text-secondary">{isVi ? 'Thêm một bài học, gần hơn mục tiêu.' : 'One more lesson, one step closer.'}</p></div>
        </div>
        {unfinished.length > 0 && <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">{unfinished.length} {isVi ? 'khóa' : 'courses'}</span>}
      </header>

      {visibleCourses.length > 0 ? <div className="divide-y divide-border/60 px-5">
        {visibleCourses.map((course, index) => {
          const progress = progressOf(course)
          const started = progress > 0 || course.completed_lessons_count > 0
          return <Link key={course.course_id} href={buildCourseUrl({ id: course.course_id, title: course.title })}
            className="group flex items-start gap-3 rounded-xl py-4 outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary">
            <span aria-hidden="true" className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${index === 0 ? 'bg-primary/10 text-primary' : 'bg-surface-subtle text-text-secondary'}`}><GraduationCap size={18} /></span>
            <div className="min-w-0 flex-1">
              <h4 className="line-clamp-2 text-xs font-semibold leading-relaxed text-text-primary transition-colors group-hover:text-primary" title={course.title}>{course.title}</h4>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                <span className="text-text-tertiary">{course.total_lessons_count > 0
                  ? `${course.completed_lessons_count}/${course.total_lessons_count} ${isVi ? 'bài học' : 'lessons'}`
                  : (started ? (isVi ? 'Đang học' : 'In progress') : (isVi ? 'Chưa bắt đầu' : 'Not started'))}</span>
                <span className="font-bold tabular-nums text-primary">{progress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-primary/[0.07]" role="progressbar" aria-label={course.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div className="h-full rounded-full bg-primary/70" style={{ width: `${progress}%` }} /></div>
              <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-primary"><Play size={10} />{started ? (isVi ? 'Học tiếp' : 'Continue') : (isVi ? 'Bắt đầu học' : 'Start learning')}<ArrowRight size={11} className="transition-transform group-hover:translate-x-0.5" /></span>
            </div>
          </Link>
        })}
      </div> : <div className="px-5 py-6 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">{allCompleted ? <CheckCircle2 size={23} /> : <GraduationCap size={23} />}</span>
        <h4 className="mt-3 text-xs font-bold text-text-primary">{allCompleted ? (isVi ? 'Bạn đã hoàn thành các khóa học!' : 'You have completed your courses!') : (isVi ? 'Bắt đầu hành trình học của bạn' : 'Start your learning journey')}</h4>
        <p className="mt-1.5 text-[11px] leading-relaxed text-text-secondary">{allCompleted ? (isVi ? 'Khám phá khóa học mới để tiếp tục nâng cao kỹ năng.' : 'Explore a new course to keep improving your skills.') : (isVi ? 'Chọn một khóa học phù hợp để theo dõi tiến độ ngay tại đây.' : 'Choose a course and track your progress right here.')}</p>
      </div>}

      <Link href={unfinished.length ? '/progress' : '/courses'} className="flex items-center justify-center gap-2 border-t border-border/70 bg-surface-subtle/40 px-5 py-3.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary">
        {unfinished.length ? (isVi ? 'Xem tất cả khóa đang học' : 'View all your courses') : (isVi ? 'Khám phá khóa học' : 'Explore courses')}<ArrowRight size={14} />
      </Link>
    </section>
  )
}
