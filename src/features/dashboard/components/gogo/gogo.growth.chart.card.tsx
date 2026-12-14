'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, GraduationCap, TrendingUp } from 'lucide-react'
import { AppSelect } from '@/components/select'
import { GrowthAreaChart, type GrowthChartSeries } from '@/components/growth.area.chart'
import type { CourseTestAttemptItem } from '@/features/progress/types/course.test.attempt'
import type { ChapterCourseMetadata } from '@/features/progress/utils/course.chapter.analytics'
import {
  buildCourseGrowthAttempts, courseGrowthPoints,
  type CourseGrowthAttempt, type CourseGrowthMode, type CourseGrowthSkill, type CourseGrowthView,
} from '@/features/progress/utils/course.growth.analytics'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface GogoGrowthChartCardProps {
  attempts: CourseTestAttemptItem[]
  courses: ReadonlyMap<string, ChapterCourseMetadata>
  isLoading?: boolean
  isError?: boolean
}

const PAGE_SIZE = 5
const CHAPTER_COLOR = '#2563eb'
const FINAL_COLOR = '#7c3aed'

function reviewHref(row: CourseGrowthAttempt) {
  const query = new URLSearchParams({ sourceType: 'COURSE', courseId: row.attempt.course_id, testType: row.attempt.test_type, title: row.title })
  if (row.attempt.module_id) query.set('moduleId', row.attempt.module_id)
  return `/exam-history/${encodeURIComponent(row.attempt.attempt_id)}?${query}`
}

export function GogoGrowthChartCard({ attempts, courses, isLoading = false, isError = false }: GogoGrowthChartCardProps) {
  useUiLanguage()
  const [mode, setMode] = useState<CourseGrowthMode>('2SKILLS')
  const [view, setView] = useState<CourseGrowthView>('internal')
  const [skill, setSkill] = useState<CourseGrowthSkill>('lr')
  const [courseId, setCourseId] = useState('all')
  const [page, setPage] = useState(1)
  const records = buildCourseGrowthAttempts(attempts, courses)
  const modeRows = records.filter(row => row.mode === mode)
  const courseRows = modeRows.filter(row => courseId === 'all' || row.attempt.course_id === courseId)
  const rows = courseRows.filter(row => view === 'internal' || row.stage === view)
  const chartSkill = mode === '2SKILLS' ? 'lr' : skill
  const points = courseGrowthPoints(courseRows, view, chartSkill)
  const series: GrowthChartSeries[] = view === 'internal' ? [
    { id: 'chapter', name: tUi('Kiểm tra chương'), color: CHAPTER_COLOR, data: courseGrowthPoints(courseRows.filter(row => row.stage === 'chapter'), view, chartSkill) },
    { id: 'final', name: tUi('Thi cuối khóa'), color: FINAL_COLOR, data: courseGrowthPoints(courseRows.filter(row => row.stage === 'final'), view, chartSkill) },
  ] : [{ id: view, name: view === 'chapter' ? tUi('Ước tính TOEIC từng chương') : tUi('Ước tính TOEIC cuối khóa'), color: view === 'chapter' ? CHAPTER_COLOR : FINAL_COLOR, data: points }]
  const max = view === 'internal' ? 100 : chartSkill === 'lr' ? 990 : 200
  const ready = !isLoading && !isError
  const latestInternal = [...courseRows].reverse().find(row => row.internalScore !== null)?.internalScore ?? null
  const latestChapter = [...courseRows].reverse().find(row => row.stage === 'chapter' && row.lr !== null)?.lr ?? null
  const latestFinal = [...courseRows].reverse().find(row => row.stage === 'final' && row.lr !== null)?.lr ?? null
  const courseOptions = Array.from(new Map(modeRows.map(row => [row.attempt.course_id, row.courseTitle])).entries()).map(([value, label]) => ({ value, label }))
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, pages)
  const visibleRows = [...rows].reverse().slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const tabs: Array<{ key: CourseGrowthView; label: string; count: number }> = [
    { key: 'internal', label: tUi('Điểm bài làm /100'), count: courseRows.length },
    { key: 'chapter', label: tUi('Ước tính TOEIC từng chương'), count: courseRows.filter(row => row.stage === 'chapter').length },
    { key: 'final', label: tUi('Ước tính TOEIC cuối khóa'), count: courseRows.filter(row => row.stage === 'final').length },
  ]

  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-border bg-surface shadow-xs" aria-label={tUi('Biểu đồ phát triển năng lực')}>
      <div className="space-y-5 border-b border-border/70 bg-gradient-to-br from-blue-500/[0.04] via-transparent to-violet-500/[0.04] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm shadow-blue-600/20"><TrendingUp size={20} /></span>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-text-primary">{tUi('Biểu đồ phát triển năng lực')}</h3>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-text-secondary">{tUi('Theo dõi riêng điểm bài làm và điểm TOEIC ước tính qua các lượt thi.')}</p>
            </div>
          </div>
          <div className="flex shrink-0 gap-1 rounded-xl border border-border bg-surface-subtle p-1" aria-label={tUi('Hệ kỹ năng')}>
            {(['2SKILLS', '4SKILLS'] as const).map(value => (
              <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setMode(value); setCourseId('all'); setPage(1) }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary cursor-pointer ${mode === value ? 'bg-surface text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
                {value === '2SKILLS' ? tUi('Khóa 2 kỹ năng') : tUi('Khóa 4 kỹ năng')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <ScoreTile label={tUi('Bài làm gần nhất')} value={ready ? latestInternal : null} max={100} tone="slate" icon="internal" />
          <ScoreTile label={tUi('Ước tính TOEIC chương gần nhất · L&R')} value={ready ? latestChapter : null} max={990} tone="blue" icon="chapter" />
          <ScoreTile label={tUi('Ước tính TOEIC cuối khóa gần nhất · L&R')} value={ready ? latestFinal : null} max={990} tone="violet" icon="final" />
        </div>

        <div className="flex flex-col justify-between gap-3">
          <div className="grid grid-cols-1 gap-1 rounded-2xl bg-surface-subtle p-1 sm:grid-cols-3" aria-label={tUi('Loại điểm hiển thị')}>
            {tabs.map(tab => (
              <button key={tab.key} type="button" aria-pressed={view === tab.key} onClick={() => { setView(tab.key); setPage(1) }}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary cursor-pointer ${view === tab.key ? 'bg-surface text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
                {tab.label}<span className="rounded-md bg-primary/[0.06] px-1.5 py-0.5 text-[10px] tabular-nums">{ready ? tab.count : '—'}</span>
              </button>
            ))}
          </div>
          <div className="w-full 2xl:w-52 2xl:shrink-0">
            <AppSelect value={courseId} onChange={value => { setCourseId(value); setPage(1) }} options={[{ value: 'all', label: tUi('Tất cả khóa học') }, ...courseOptions]} ariaLabel={tUi('Lọc theo khóa học')} className="w-full" />
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-text-secondary">
            {view === 'internal' ? <>
              <Legend color={CHAPTER_COLOR} label={tUi('Kiểm tra chương')} />
              <Legend color={FINAL_COLOR} label={tUi('Thi cuối khóa')} />
              <span className="rounded-md border border-border px-2 py-1">{tUi('Thang điểm /100')}</span>
            </> : <>
              <Legend color={view === 'chapter' ? CHAPTER_COLOR : FINAL_COLOR} label={view === 'chapter' ? tUi('Ước tính TOEIC từng chương') : tUi('Ước tính TOEIC cuối khóa')} />
              <span className="rounded-md border border-border px-2 py-1">{chartSkill === 'lr' ? 'L&R /990' : chartSkill === 'speaking' ? 'Speaking /200' : 'Writing /200'}</span>
            </>}
          </div>
          {mode === '4SKILLS' && view !== 'internal' && <div className="flex gap-1 rounded-lg bg-surface-subtle p-1" aria-label={tUi('Kỹ năng TOEIC')}>
            {(['lr', 'speaking', 'writing'] as const).map(value => <button key={value} type="button" aria-pressed={chartSkill === value} onClick={() => setSkill(value)}
              className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-primary cursor-pointer ${chartSkill === value ? 'bg-surface text-primary shadow-sm' : 'text-text-secondary'}`}>
              {value === 'lr' ? 'L&R' : value === 'speaking' ? 'Speaking' : 'Writing'}
            </button>)}
          </div>}
        </div>

        {ready ? <GrowthAreaChart key={`${mode}:${courseId}:${view}:${chartSkill}`} series={series} height={260} minVal={0} maxVal={max}
          yAxisTicks={max === 100 ? [0, 25, 50, 75, 100] : max === 990 ? [0, 250, 500, 750, 990] : [0, 50, 100, 150, 200]}
          emptyMessage={rows.length && view !== 'internal' ? tUi('Các bài này chưa có điểm TOEIC quy đổi. Bạn vẫn có thể xem điểm /100 bên dưới.') : tUi('Chưa có lượt thi cho lựa chọn này.')}
        /> : <div role="status" className="flex min-h-64 items-center justify-center rounded-2xl border border-dashed border-border p-5 text-center text-sm text-text-secondary">
          {isError ? tUi('Chưa tải được lịch sử bài thi. Vui lòng thử lại.') : tUi('Đang tải lịch sử bài thi…')}
        </div>}
        <p className="text-[11px] leading-relaxed text-text-tertiary">{view === 'internal'
          ? tUi('Mỗi điểm là một lượt thi. Điểm /100 dùng để xét đạt theo ngưỡng của từng bài.')
          : tUi('Điểm TOEIC là ước tính tham khảo. L&R, Speaking và Writing được hiển thị trên thang điểm riêng.')}</p>

        {ready && rows.length > 0 && <div className="overflow-hidden rounded-2xl border border-border">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-subtle/50 px-4 py-3">
            <h4 className="text-xs font-bold text-text-primary">{tUi('Các bài thi đã làm')}</h4>
            <span className="text-[11px] text-text-secondary">{tUi('{{v0}} lượt thi', { v0: rows.length })}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-xs">
              <caption className="sr-only">{tUi('Đối chiếu điểm bài làm và điểm TOEIC ước tính của từng lượt thi')}</caption>
              <thead className="border-y border-border bg-surface-subtle/30 text-[10px] font-semibold text-text-secondary">
                <tr><th scope="col" className="px-4 py-2.5">{tUi('Bài thi / Khóa học')}</th><th scope="col" className="px-3 py-2.5 text-right">{tUi('Bài làm /100')}</th><th scope="col" className="px-3 py-2.5 text-right text-blue-600 dark:text-blue-300">{tUi('Ước tính TOEIC')}<br />L&amp;R /990</th>
                  {mode === '4SKILLS' && <><th scope="col" className="px-3 py-2.5 text-right">{tUi('Ước tính TOEIC')}<br />Speaking /200</th><th scope="col" className="px-3 py-2.5 text-right">{tUi('Ước tính TOEIC')}<br />Writing /200</th></>}
                  <th scope="col" className="px-3 py-2.5"><span className="sr-only">{tUi('Chi tiết')}</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {visibleRows.map(row => <tr key={JSON.stringify([row.attempt.course_id, row.attempt.test_type, row.attempt.attempt_id])} className="hover:bg-surface-subtle/40">
                  <td className="max-w-[240px] px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5"><span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${row.stage === 'final' ? 'bg-violet-500/10 text-violet-700 dark:text-violet-300' : 'bg-blue-500/10 text-blue-700 dark:text-blue-300'}`}>{row.title}</span><span className="text-[10px] text-text-tertiary">{tUi('Lần {{v0}}', { v0: row.ordinal })}</span></div>
                    <p className="mt-1 truncate font-medium text-text-primary" title={row.courseTitle}>{row.courseTitle}</p>
                    <p className="mt-0.5 text-[10px] text-text-tertiary">{row.date}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right"><span className="font-bold tabular-nums text-text-primary">{row.internalScore ?? '—'}</span>
                    <p className={`mt-1 text-[10px] ${row.attempt.is_passed === true ? 'text-emerald-600 dark:text-emerald-400' : 'text-text-tertiary'}`}>{row.attempt.is_passed === true ? tUi('Đạt') : row.attempt.is_passed === false ? tUi('Chưa đạt') : tUi('Chờ chấm')}</p>
                  </td>
                  <td className="px-3 py-3 text-right font-bold tabular-nums text-blue-600 dark:text-blue-300">{row.lr ?? '—'}</td>
                  {mode === '4SKILLS' && <><td className="px-3 py-3 text-right font-semibold tabular-nums text-text-primary">{row.speaking ?? '—'}</td><td className="px-3 py-3 text-right font-semibold tabular-nums text-text-primary">{row.writing ?? '—'}</td></>}
                  <td className="px-3 py-3"><Link href={reviewHref(row)} aria-label={tUi('Xem bài làm {{v0}}', { v0: row.title })} className="inline-flex size-8 items-center justify-center rounded-lg border border-border text-text-secondary hover:border-primary/30 hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"><ArrowUpRight size={15} /></Link></td>
                </tr>)}
              </tbody>
            </table>
          </div>
          {pages > 1 && <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
            <span className="text-[11px] text-text-secondary">{tUi('Trang {{v0}} / {{v1}}', { v0: currentPage, v1: pages })}</span>
            <div className="flex gap-1"><button type="button" aria-label={tUi('Trang trước')} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-lg border border-border p-1.5 text-text-secondary hover:bg-surface-subtle disabled:opacity-35 cursor-pointer disabled:cursor-default"><ChevronLeft size={15} /></button><button type="button" aria-label={tUi('Trang sau')} disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="rounded-lg border border-border p-1.5 text-text-secondary hover:bg-surface-subtle disabled:opacity-35 cursor-pointer disabled:cursor-default"><ChevronRight size={15} /></button></div>
          </div>}
        </div>}
      </div>
    </section>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: color }} />{label}</span>
}

function ScoreTile({ label, value, max, tone, icon }: { label: string; value: number | null; max: number; tone: 'slate' | 'blue' | 'violet'; icon: 'internal' | 'chapter' | 'final' }) {
  const Icon = icon === 'final' ? GraduationCap : icon === 'chapter' ? BookOpen : TrendingUp
  const color = tone === 'blue' ? 'text-blue-600 dark:text-blue-300' : tone === 'violet' ? 'text-violet-600 dark:text-violet-300' : 'text-text-primary'
  return <div className="min-w-0 rounded-2xl border border-border/80 bg-surface p-3">
    <div className="flex items-start gap-2"><Icon size={15} className={`mt-0.5 shrink-0 ${color}`} /><p className="text-[11px] leading-relaxed text-text-secondary">{label}</p></div>
    <p className={`mt-2 flex items-baseline gap-1 pl-[23px] font-bold tabular-nums ${color}`}><span className="text-2xl leading-none">{value ?? '—'}</span><span className="text-[11px] font-medium text-text-tertiary">/{max}</span></p>
  </div>
}
