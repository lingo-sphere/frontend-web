// Thẻ giới thiệu phiên luyện nghe toàn màn hình dạng 2 cột kèm thông số bài tập, quy trình và nút khởi tạo.
'use client'

import {
  Headphones,
  Camera,
  MessageSquare,
  Users,
  Mic,
  PenTool,
  Clock,
  CloudCheck,
  Sparkles,
  Play,
  Lightbulb,
  Volume2,
  BookOpenCheck,
  SlidersHorizontal,
  ClipboardList,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import type { ListeningKind } from '@/features/practice/types/listening-lifecycle'

export interface ListeningSetupPreview {
  titleEn?: string
  difficulty?: string
  cefrLevel?: string
  categoryLabel?: string
  durationSeconds?: number
  questionCount?: number
  totalSegments?: number
  totalWords?: number
}

interface ListeningSetupCardProps {
  kind: ListeningKind
  title: string
  vi: boolean
  busy: boolean
  error?: string
  isRandomMode: boolean
  difficulty: string
  preview?: ListeningSetupPreview
  onDifficultyChange: (val: string) => void
  preset: string
  onPresetChange: (value: string) => void
  onStart: () => void
}

const PART_META: Record<
  ListeningKind,
  {
    badgeVi: string
    badgeEn: string
    shortNameVi: string
    shortNameEn: string
    answerFormatVi: string
    answerFormatEn: string
    subtitleVi: string
    subtitleEn: string
    tipVi: string
    tipEn: string
    icon: typeof Headphones
    gradient: string
  }
> = {
  part1: {
    badgeVi: 'TOEIC PART 1 · MÔ TẢ HÌNH ẢNH',
    badgeEn: 'TOEIC PART 1 · PHOTOGRAPHS',
    shortNameVi: 'Part 1 — Mô tả tranh',
    shortNameEn: 'Part 1 — Photographs',
    answerFormatVi: 'Trắc nghiệm 4 đáp án (A, B, C, D)',
    answerFormatEn: '4 multiple-choice options (A–D)',
    subtitleVi: 'Nghe 4 câu mô tả bức ảnh và chọn câu diễn đạt sát thực tế nhất.',
    subtitleEn: 'Listen to 4 statements about a photograph and pick the best match.',
    tipVi:
      'Quan sát kỹ nhân vật, hành động đang diễn ra và vị trí đồ vật trong ảnh để loại nhanh đáp án bẫy đồng âm.',
    tipEn:
      'Scan the people, main action, and background objects to quickly rule out similar-sounding distractors.',
    icon: Camera,
    gradient: 'from-[#141B69] via-[#222CC2] to-[#3B4AE8]',
  },
  part2: {
    badgeVi: 'TOEIC PART 2 · HỎI & ĐÁP',
    badgeEn: 'TOEIC PART 2 · QUESTION & RESPONSE',
    shortNameVi: 'Part 2 — Hỏi & Đáp',
    shortNameEn: 'Part 2 — Question & Response',
    answerFormatVi: 'Trắc nghiệm 3 đáp án (A, B, C)',
    answerFormatEn: '3 multiple-choice options (A–C)',
    subtitleVi: 'Nghe 1 câu hỏi hoặc phát biểu ngắn và chọn phản hồi tự nhiên nhất (A, B, C).',
    subtitleEn: 'Listen to a short question or statement and select the most natural response.',
    tipVi:
      'Tập trung 3 từ đầu tiên (Wh-question, trợ động từ) và chú ý các câu trả lời gián tiếp thường gặp trong TOEIC.',
    tipEn:
      'Catch the opening question word or auxiliary verb, and watch out for indirect responses.',
    icon: MessageSquare,
    gradient: 'from-[#14206A] via-[#1D4ED8] to-[#2563EB]',
  },
  part3: {
    badgeVi: 'TOEIC PART 3 · HỘI THOẠI NGẮN',
    badgeEn: 'TOEIC PART 3 · CONVERSATIONS',
    shortNameVi: 'Part 3 — Hội thoại ngắn',
    shortNameEn: 'Part 3 — Short Conversations',
    answerFormatVi: 'Chùm câu hỏi trắc nghiệm (A–D)',
    answerFormatEn: 'Grouped comprehension questions (A–D)',
    subtitleVi: 'Nghe hội thoại giữa 2–3 người và trả lời chùm câu hỏi đọc hiểu ngữ cảnh.',
    subtitleEn: 'Listen to a short conversation and answer the comprehension question set.',
    tipVi:
      'Đọc lướt câu hỏi trước khi bật audio để định vị từ khóa người nói, mục đích và hành động tiếp theo.',
    tipEn:
      'Skim the questions before pressing play so you know which speaker details and actions to track.',
    icon: Users,
    gradient: 'from-[#1E1B5E] via-[#4338CA] to-[#6366F1]',
  },
  part4: {
    badgeVi: 'TOEIC PART 4 · BÀI NÓI NGẮN',
    badgeEn: 'TOEIC PART 4 · SHORT TALKS',
    shortNameVi: 'Part 4 — Bài nói ngắn',
    shortNameEn: 'Part 4 — Short Talks',
    answerFormatVi: 'Chùm câu hỏi trắc nghiệm (A–D)',
    answerFormatEn: 'Grouped comprehension questions (A–D)',
    subtitleVi: 'Nghe bài thông báo, bản tin hoặc hướng dẫn đơn và trả lời câu hỏi trọng tâm.',
    subtitleEn:
      'Listen to an announcement, report, or speech and answer key comprehension questions.',
    tipVi:
      'Câu hỏi thường bám sát trình tự bài nói: mở đầu là bối cảnh, phần giữa là chi tiết chính, phần cuối là yêu cầu hành động.',
    tipEn:
      'Questions follow the talk order: context at the start, core details in the middle, next steps at the end.',
    icon: Mic,
    gradient: 'from-[#23195C] via-[#5B21B6] to-[#7C3AED]',
  },
  dictation: {
    badgeVi: 'NGHE CHÉP CHÍNH TẢ · DICTATION',
    badgeEn: 'INTENSIVE LISTENING · DICTATION',
    shortNameVi: 'Nghe chép chính tả',
    shortNameEn: 'Dictation Practice',
    answerFormatVi: 'Điền từ theo từng phân đoạn audio',
    answerFormatEn: 'Fill in missing words per segment',
    subtitleVi: 'Nghe từng phân đoạn âm thanh và điền chính xác từ/cụm từ còn thiếu.',
    subtitleEn: 'Listen segment by segment and type the missing words accurately.',
    tipVi:
      'Chỉnh tốc độ 0.75× nếu cần nghe rõ âm nối (linking sounds) và đuôi số nhiều/quá khứ (-s, -ed).',
    tipEn: 'Slow playback to 0.75× when catching connected speech and word endings (-s, -ed).',
    icon: PenTool,
    gradient: 'from-[#0F2C59] via-[#0F4C81] to-[#0284C7]',
  },
}

function formatDifficulty(level: string | undefined, vi: boolean): string | null {
  if (!level) return null
  const upper = level.toUpperCase()
  if (upper === 'EASY') return vi ? 'Cơ bản' : 'Easy'
  if (upper === 'MEDIUM') return vi ? 'Trung bình' : 'Medium'
  if (upper === 'HARD') return vi ? 'Nâng cao' : 'Hard'
  return level
}

function formatDuration(seconds: number | undefined, vi: boolean): string | null {
  if (!seconds || seconds <= 0) return null
  if (seconds < 60) return `${Math.round(seconds)}${vi ? ' giây' : 's'}`
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  return secs > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${mins} ${vi ? 'phút' : 'min'}`
}

export function ListeningSetupCard({
  kind,
  title,
  vi,
  busy,
  error,
  isRandomMode,
  difficulty,
  preview,
  onDifficultyChange,
  onStart,
  preset,
  onPresetChange,
}: ListeningSetupCardProps) {
  const meta = PART_META[kind]
  const PartIcon = meta.icon
  const difficultyLabel = formatDifficulty(preview?.difficulty, vi)
  const durationLabel = formatDuration(preview?.durationSeconds, vi)
  const showEnglishSubtitle =
    Boolean(preview?.titleEn) &&
    preview?.titleEn?.trim().toLowerCase() !== title.trim().toLowerCase()

  const thirdFeature = durationLabel
    ? {
        icon: Volume2,
        title: vi ? `Audio chuẩn (~${durationLabel})` : `Studio audio (~${durationLabel})`,
        desc: vi
          ? 'Hỗ trợ điều chỉnh tốc độ 0.5× – 1.5× và tua lại đoạn khó.'
          : 'Adjust speed from 0.5× to 1.5× and replay tricky parts.',
        tint: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
      }
    : preview?.totalSegments && preview.totalSegments > 0
      ? {
          icon: BookOpenCheck,
          title: vi
            ? `${preview.totalSegments} phân đoạn${preview.totalWords ? ` · ${preview.totalWords} từ` : ''}`
            : `${preview.totalSegments} segments${preview.totalWords ? ` · ${preview.totalWords} words` : ''}`,
          desc: vi
            ? 'Kiểm tra từng đoạn và hiển thị gợi ý khi cần hỗ trợ.'
            : 'Check each segment individually with guided hints.',
          tint: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
        }
      : {
          icon: BookOpenCheck,
          title: vi ? 'Đáp án & Transcript chi tiết' : 'Answers & Full Transcript',
          desc: vi
            ? 'Xem lời thoại song ngữ và giải thích ngay sau khi nộp bài.'
            : 'Review bilingual transcripts and explanations right after submission.',
          tint: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
        }

  const ThirdIcon = thirdFeature.icon

  const specRows: Array<{ label: string; value: string }> = [
    { label: vi ? 'Dạng bài' : 'Format', value: vi ? meta.shortNameVi : meta.shortNameEn },
    { label: vi ? 'Hình thức' : 'Response', value: vi ? meta.answerFormatVi : meta.answerFormatEn },
    ...(preview?.cefrLevel
      ? [{ label: vi ? 'Khung trình độ' : 'CEFR Level', value: `CEFR ${preview.cefrLevel}` }]
      : []),
    ...(difficultyLabel ? [{ label: vi ? 'Độ khó' : 'Difficulty', value: difficultyLabel }] : []),
    ...(preview?.categoryLabel
      ? [{ label: vi ? 'Phân loại' : 'Category', value: preview.categoryLabel }]
      : []),
    ...(durationLabel
      ? [{ label: vi ? 'Thời lượng audio' : 'Audio length', value: `~${durationLabel}` }]
      : []),
    ...(preview?.questionCount && preview.questionCount > 0
      ? [
          {
            label: vi ? 'Số câu hỏi' : 'Questions',
            value: `${preview.questionCount} ${vi ? 'câu hỏi' : 'questions'}`,
          },
        ]
      : []),
    {
      label: vi ? 'Chế độ luyện' : 'Session mode',
      value:
        kind === 'dictation' && difficulty === 'EASY'
          ? vi
            ? 'Không giới hạn · Tự động lưu'
            : 'Untimed · Auto-saved'
          : vi
            ? 'Giới hạn theo phần · Tự động lưu'
            : 'Timed groups · Auto-saved',
    },
  ]

  const practiceSteps = vi
    ? [
        {
          title: 'Quan sát & định vị',
          desc: 'Xem kỹ nội dung hiển thị trước khi nhấn phát audio.',
        },
        {
          title: 'Nghe chủ động & chọn nhanh',
          desc: 'Chỉnh tốc độ 0.5×–1.5×, chọn bằng chuột hoặc phím số 1–4.',
        },
        {
          title: 'Đối chiếu Transcript & giải thích',
          desc: 'Nộp bài để xem lời thoại song ngữ và phân tích bẫy câu hỏi.',
        },
      ]
    : [
        {
          title: 'Preview & focus',
          desc: 'Review the prompt or visual context before playing the audio.',
        },
        {
          title: 'Listen & answer quickly',
          desc: 'Adjust speed 0.5×–1.5× and answer via click or number keys 1–4.',
        },
        {
          title: 'Review Transcript & notes',
          desc: 'Submit to unlock full transcript and detailed answer explanations.',
        },
      ]

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <section className="lg:col-span-8 overflow-hidden rounded-[28px] border border-border/90 bg-card shadow-lg shadow-slate-900/5 dark:shadow-black/25">
        <div
          className={`relative overflow-hidden bg-gradient-to-br ${meta.gradient} px-6 py-7 sm:px-8 sm:py-9 text-white`}
        >
          <div
            className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white backdrop-blur-sm">
                  <PartIcon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>{vi ? meta.badgeVi : meta.badgeEn}</span>
                </span>

                {isRandomMode && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 text-[10px] font-extrabold text-amber-200">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>{vi ? 'Bộ câu hỏi ngẫu nhiên' : 'Randomized set'}</span>
                  </span>
                )}

                {preview?.cefrLevel && (
                  <span className="rounded-full border border-white/20 bg-black/20 px-2.5 py-1 text-[10px] font-bold text-indigo-100">
                    CEFR {preview.cefrLevel}
                  </span>
                )}

                {difficultyLabel && (
                  <span className="rounded-full border border-white/20 bg-black/20 px-2.5 py-1 text-[10px] font-bold text-indigo-100">
                    {difficultyLabel}
                  </span>
                )}

                {preview?.categoryLabel && (
                  <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-indigo-100">
                    {preview.categoryLabel}
                  </span>
                )}

                {preview?.questionCount && preview.questionCount > 0 ? (
                  <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white">
                    {preview.questionCount} {vi ? 'câu hỏi' : 'questions'}
                  </span>
                ) : null}
              </div>

              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl lg:text-[28px] font-black tracking-tight text-white leading-snug">
                  {title}
                </h1>
                {showEnglishSubtitle && (
                  <p className="text-xs sm:text-sm font-medium text-indigo-100/80">
                    {preview?.titleEn}
                  </p>
                )}
              </div>

              <p className="text-xs sm:text-sm leading-relaxed text-indigo-100/90 max-w-xl">
                {vi ? meta.subtitleVi : meta.subtitleEn}
              </p>
            </div>

            <div className="hidden sm:flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-md">
              <Headphones className="h-8 w-8 text-white" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Clock className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <p className="text-xs font-extrabold text-text-primary">
                {vi ? 'Không giới hạn thời gian' : 'Untimed practice'}
              </p>
              <p className="text-[11px] leading-relaxed text-text-secondary">
                {vi
                  ? 'Đồng hồ tự động đếm thời gian làm bài và không khóa đáp án khi làm lâu.'
                  : 'The elapsed timer tracks your practice time without locking answers.'}
              </p>
            </div>

            <div className="rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CloudCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <p className="text-xs font-extrabold text-text-primary">
                {vi ? 'Giữ đáp án khi tải lại trang' : 'Reload protection'}
              </p>
              <p className="text-[11px] leading-relaxed text-text-secondary">
                {vi
                  ? 'Đáp án đang làm được tự động giữ lại nếu bạn lỡ tải lại trang (F5) trong phiên hiện tại.'
                  : 'Your current answers are automatically kept if you accidentally reload the page during this session.'}
              </p>
            </div>

            <div className="rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 space-y-2">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${thirdFeature.tint}`}
              >
                <ThirdIcon className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <p className="text-xs font-extrabold text-text-primary">{thirdFeature.title}</p>
              <p className="text-[11px] leading-relaxed text-text-secondary">{thirdFeature.desc}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/60 px-4 py-3.5 dark:border-indigo-500/25 dark:bg-indigo-950/25">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-400">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {vi ? 'Mẹo làm bài hiệu quả' : 'Listening Strategy'}
              </p>
              <p className="text-xs leading-relaxed text-text-secondary">
                {vi ? meta.tipVi : meta.tipEn}
              </p>
            </div>
          </div>

          {kind === 'dictation' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-subtle/60 px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-text-primary">
                    {vi ? 'Mức luyện chép chính tả' : 'Dictation level'}
                  </p>
                  <p className="text-[11px] text-text-secondary">
                    {vi
                      ? 'Chọn mật độ ô trống phù hợp với trình độ nghe hiện tại'
                      : 'Choose blank density that fits your current listening level'}
                  </p>
                </div>
              </div>
              <AppSelect
                ariaLabel={vi ? 'Mức luyện' : 'Practice level'}
                value={difficulty}
                disabled={busy}
                onChange={onDifficultyChange}
                options={[
                  { value: 'EASY', label: vi ? 'Dễ' : 'Easy' },
                  { value: 'MEDIUM', label: vi ? 'Trung bình' : 'Medium' },
                  { value: 'HARD', label: vi ? 'Khó' : 'Hard' },
                ]}
                size="sm"
              />
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-border/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-secondary">
              {vi
                ? 'Thời gian tuân theo từng phần; riêng Dictation EASY không giới hạn. Tiến độ được tự động lưu để tiếp tục sau.'
                : 'Practice follows each group’s time limit. Progress is saved so you can resume later.'}
            </p>

            <Button
              disabled={busy}
              onClick={onStart}
              className="h-11 shrink-0 gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-blue-600 px-7 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-blue-500 hover:shadow-xl active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {busy
                ? vi
                  ? 'Đang tạo phiên…'
                  : 'Starting…'
                : vi
                  ? 'Bắt đầu luyện'
                  : 'Start practice'}
            </Button>
          </div>
        </div>
      </section>

      <aside className="lg:col-span-4 space-y-5">
        <div className="rounded-[24px] border border-border/90 bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-border/70 pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
                {vi ? 'Thông số bài luyện' : 'Session Overview'}
              </h2>
              <p className="text-[11px] text-text-tertiary">
                {vi ? 'Chi tiết phiên chuẩn bị khởi tạo' : 'Details for this practice session'}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-border/60 text-xs">
            {specRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <dt className="text-text-secondary font-medium">{row.label}</dt>
                <dd className="text-right font-bold text-text-primary">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-[24px] border border-border/90 bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
              {vi ? 'Quy trình luyện nghe hiệu quả' : 'How to get the most out of it'}
            </h2>
          </div>

          <ol className="space-y-3">
            {practiceSteps.map((step, index) => (
              <li key={step.title} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                  {index + 1}
                </span>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-text-primary">{step.title}</p>
                  <p className="text-[11px] leading-relaxed text-text-secondary">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  )
}
