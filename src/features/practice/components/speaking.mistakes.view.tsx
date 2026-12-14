// Component giao diện Sổ tay lỗi sai và ôn tập lặp lại ngắt quãng (SRS) cho kỹ năng Luyện nói (Speaking).
'use client'

import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Layers,
  Loader2,
  Mic,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import { Button } from '@/components/button'
import { Pagination } from '@/components/pagination'
import { MistakeStatCards } from '@/features/practice/components/mistake.stat.cards'
import { SpeakingGrammarActions } from '@/features/practice/components/speaking.grammar.actions'
import { SpeakingLearningFeedback } from '@/features/practice/components/speaking.learning.feedback'
import { SpeakingVocabularySaving } from '@/features/practice/components/speaking.vocabulary.saving'
import { useSpeakingMistakesQuery } from '@/features/practice/hooks/use.mistake.query'
import { grammarPracticeService } from '@/features/practice/services/grammar-practice.service'
import {
  buildLockedGrammarUnlockMessage,
  resolveTargetGrammarTopic,
} from '@/features/practice/lib/grammar.helpers'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { speakingIssueWordTarget } from '@/features/practice/lib/speaking-vocabulary'
import { useNavigate } from '@/lib/navigation'

type SpeakingSubTab =
  | 'ISSUES'
  | 'DUE'
  | 'WORDS'
  | 'PHONEMES'
  | 'GRAMMAR'
  | 'CONTEXT'

const ISSUES_PAGE_SIZE = 6
const DUE_PAGE_SIZE = 6
const WORDS_PAGE_SIZE = 9
const PHONEMES_PAGE_SIZE = 9
const GRAMMAR_PAGE_SIZE = 6
const CONTEXT_PAGE_SIZE = 9

type SpeakingSourceType = 'PRACTICE' | 'EXAM' | 'COURSE'
type SpeakingSourceMeta = {
  exam_id?: string
  attempt_id?: string
  question_number?: number
  course_id?: string
  session_id?: string
  test_type?: string
} | null

function speakingSourceBadge(
  sourceType: SpeakingSourceType | undefined,
  vi: boolean
) {
  if (sourceType === 'EXAM') {
    return {
      label: vi ? 'Bài thi TOEIC' : 'TOEIC Exam',
      className:
        'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    }
  }
  if (sourceType === 'COURSE') {
    return {
      label: vi ? 'Kiểm tra khóa học' : 'Course Test',
      className:
        'bg-violet-500/10 border-violet-500/30 text-violet-700 dark:text-violet-300',
    }
  }
  return {
    label: vi ? 'Luyện nói' : 'Speaking Practice',
    className:
      'bg-slate-500/10 border-border/70 text-text-secondary',
  }
}

function speakingSourceLink(
  sourceType: SpeakingSourceType | undefined,
  meta: SpeakingSourceMeta | undefined,
  vi: boolean
) {
  if (sourceType === 'EXAM' && meta?.attempt_id) {
    return {
      href: `/exam-history/${encodeURIComponent(meta.attempt_id)}`,
      label: vi ? 'Xem kết quả bài thi' : 'View exam result',
    }
  }
  if (sourceType === 'COURSE' && meta?.course_id) {
    return {
      href: `/course/${encodeURIComponent(meta.course_id)}`,
      label: vi ? 'Xem bài kiểm tra khóa học' : 'View course test',
    }
  }
  return null
}

function speakingPracticeHref(
  exerciseId: string | undefined,
  sourceType: SpeakingSourceType | undefined,
  recommendedExerciseId: string | null | undefined,
  focus?: string,
  filters?: {
    contextId?: string
    grammarKnowledgeId?: string
    exerciseType?: string
    topicName?: string
  }
) {
  const targetId =
    (sourceType || 'PRACTICE') === 'PRACTICE'
      ? exerciseId
      : recommendedExerciseId || undefined
  const query = new URLSearchParams()
  if (targetId) query.set('exercise_id', targetId)
  if (focus) query.set('focus', focus)
  if (filters?.contextId) query.set('context_id', filters.contextId)
  if (filters?.grammarKnowledgeId) query.set('grammar_knowledge_id', filters.grammarKnowledgeId)
  if (filters?.exerciseType) query.set('exercise_type', filters.exerciseType)
  if (filters?.topicName) query.set('topic_name', filters.topicName)
  const qs = query.toString()
  return qs ? `/speaking?${qs}` : '/speaking'
}

function paginateItems<T>(items: T[], page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    safePage,
    totalPages,
  }
}

export function SpeakingMistakesView() {
  const navigate = useNavigate()
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const { data, isLoading } = useSpeakingMistakesQuery()
  const userId = useAuthStore((s) => s.user?.user_id)
  const grammarTopicsQuery = useQuery({
    queryKey: ['grammar-topics-all', userId, 'mistakes-lock-check'],
    queryFn: () => grammarPracticeService.getTopics(undefined, userId),
    enabled: Boolean(userId),
    staleTime: 60_000,
  })
  const grammarTopics = useMemo(() => grammarTopicsQuery.data || [], [grammarTopicsQuery.data])
  const contentRef = useRef<HTMLDivElement | null>(null)

  const [selectedSubTab, setSelectedSubTab] = useState<SpeakingSubTab | null>(
    null
  )
  const [subTabPage, setSubTabPage] = useState(1)
  const [wordSearch, setWordSearch] = useState('')
  const [playingWord, setPlayingWord] = useState<string | null>(null)
  const [showAllScheduled, setShowAllScheduled] = useState(false)

  const summary = data?.summary || {
    total_due_today: 0,
    total_scheduled: 0,
    total_mispronounced_words: 0,
    total_phoneme_errors: 0,
    total_grammar_errors: 0,
    overall_speaking_score: 0,
  }

  const learningIssues = useMemo(
    () => data?.learning_issues || [],
    [data?.learning_issues]
  )
  const dueExercises = data?.due_exercises || []
  const allScheduledExercises = data?.all_scheduled_exercises || []
  const mispronouncedWords = useMemo(
    () => data?.mispronounced_words || [],
    [data?.mispronounced_words]
  )
  const phonemeErrors = data?.phoneme_errors || []
  const grammarErrors = data?.grammar_errors || []
  const contextImprovements = data?.context_improvements || []

  const activeSubTab: SpeakingSubTab =
    selectedSubTab === 'ISSUES' && learningIssues.length === 0
      ? 'DUE'
      : selectedSubTab === 'CONTEXT' && contextImprovements.length === 0
        ? 'DUE'
        : selectedSubTab ?? (learningIssues.length > 0 ? 'ISSUES' : 'DUE')

  const handleSelectSubTab = (tab: SpeakingSubTab) => {
    setSelectedSubTab(tab)
    setSubTabPage(1)
  }

  const handlePageChange = (nextPage: number) => {
    setSubTabPage(nextPage)
    contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handlePlayWord = (word: string) => {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(word)
    utterance.lang = 'en-US'
    utterance.rate = 0.85
    setPlayingWord(word)
    utterance.onend = () => setPlayingWord(null)
    utterance.onerror = () => setPlayingWord(null)
    window.speechSynthesis.speak(utterance)
  }

  const filteredWords = useMemo(() => {
    const query = wordSearch.trim().toLowerCase()
    if (!query) return mispronouncedWords
    return mispronouncedWords.filter((item) =>
      item.word.toLowerCase().includes(query)
    )
  }, [mispronouncedWords, wordSearch])

  const displayedExercises = showAllScheduled
    ? allScheduledExercises
    : dueExercises

  const pagedExercises = paginateItems(
    displayedExercises,
    subTabPage,
    DUE_PAGE_SIZE
  )
  const pagedWords = paginateItems(filteredWords, subTabPage, WORDS_PAGE_SIZE)
  const pagedPhonemes = paginateItems(
    phonemeErrors,
    subTabPage,
    PHONEMES_PAGE_SIZE
  )
  const pagedGrammar = paginateItems(
    grammarErrors,
    subTabPage,
    GRAMMAR_PAGE_SIZE
  )
  const pagedContexts = paginateItems(
    contextImprovements,
    subTabPage,
    CONTEXT_PAGE_SIZE
  )

  const vocabularyTargets = useMemo(
    () => [
      ...learningIssues
        .filter(
          (issue) =>
            issue.kind === 'PRONUNCIATION' &&
            (issue.source_type || 'PRACTICE') === 'PRACTICE' &&
            Boolean(issue.attempt_id)
        )
        .map((issue) => speakingIssueWordTarget(issue)),
      ...mispronouncedWords
        .filter(
          (word) =>
            (word.source_type || 'PRACTICE') === 'PRACTICE' &&
            Boolean(word.last_attempt_id)
        )
        .map((word) => ({
          attempt_id: word.last_attempt_id || '',
          turn_number: word.last_turn_number ?? 0,
          word: word.word,
        })),
    ],
    [learningIssues, mispronouncedWords]
  )

  return (
    <SpeakingVocabularySaving targets={vocabularyTargets}>
      {(actions) => (
        <div className="space-y-6">
          <div className="relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl border border-indigo-500/20">
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-white/10 text-indigo-200 border border-white/10">
                  <Mic size={19} />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Adaptive Speaking Remedial & Spaced Repetition (SRS SM-2)
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                {vi
                  ? 'Sổ tay sửa lỗi phát âm & Luyện nói thích ứng'
                  : 'Pronunciation & Adaptive Speaking Vault'}
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed">
                {vi
                  ? 'Hệ thống tự động bóc tách từ phát âm sai, lỗi âm vị IPA, lỗi ngữ pháp giao tiếp và lên lịch ôn tập SM-2 ngắt quãng theo từng bài nói cụ thể.'
                  : 'Automatically extracts mispronounced words, weak IPA phonemes, spoken grammar errors, and schedules SM-2 spaced repetition reviews.'}
              </p>
            </div>

            {summary.total_due_today > 0 && (
              <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                <div className="px-3.5 py-1.5 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center gap-1.5">
                  <Calendar size={14} className="text-rose-300" />
                  <span>
                    {vi
                      ? `${summary.total_due_today} bài nói đến hạn ôn tập hôm nay!`
                      : `${summary.total_due_today} speaking tasks due today!`}
                  </span>
                </div>
                {dueExercises.length > 0 && (
                  <Button
                    onClick={() =>
                      navigate(
                        speakingPracticeHref(
                          dueExercises[0].exercise_id,
                          dueExercises[0].source_type,
                          dueExercises[0].recommended_exercise_id
                        )
                      )
                    }
                    size="lg"
                    className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/30 gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} />
                    <span>
                      {vi
                        ? `Bắt đầu luyện ngay (${summary.total_due_today})`
                        : `Start practicing (${summary.total_due_today})`}
                    </span>
                  </Button>
                )}
              </div>
            )}
          </div>

          <MistakeStatCards
            columns={5}
            items={[
              {
                id: 'speaking-due',
                label: vi ? 'Cần ôn hôm nay' : 'Due Today',
                value: summary.total_due_today,
                subtitle: vi
                  ? 'Bài nói đến lịch nhắc SM-2'
                  : 'Tasks due for SM-2 review',
                badge:
                  summary.total_due_today > 0
                    ? vi
                      ? '▲ Ưu tiên'
                      : '▲ Priority'
                    : vi
                      ? '✓ Xong'
                      : '✓ Done',
                badgeTone: summary.total_due_today > 0 ? 'danger' : 'positive',
                icon: Calendar,
                tone: 'rose',
              },
              {
                id: 'speaking-words',
                label: vi ? 'Từ sai âm' : 'Mispronounced',
                value: summary.total_mispronounced_words,
                subtitle: vi
                  ? 'Từ cần luyện lại phát âm chuẩn'
                  : 'Words to practice again',
                icon: Volume2,
                tone: 'amber',
              },
              {
                id: 'speaking-phonemes',
                label: vi ? 'Âm vị IPA yếu' : 'Weak IPA',
                value: summary.total_phoneme_errors,
                subtitle: vi
                  ? 'Âm tiết thường phát âm lệch'
                  : 'Phonemes needing focus',
                icon: Layers,
                tone: 'purple',
              },
              {
                id: 'speaking-grammar',
                label: vi ? 'Lỗi ngữ pháp nói' : 'Spoken Grammar',
                value: summary.total_grammar_errors,
                subtitle: vi
                  ? 'Điểm ngữ pháp ghi nhận khi nói'
                  : 'Grammar issues from speech',
                icon: AlertTriangle,
                tone: 'blue',
              },
              {
                id: 'speaking-score',
                label: vi ? 'Điểm nói TB' : 'Avg Speaking',
                value:
                  summary.overall_speaking_score > 0
                    ? `${summary.overall_speaking_score}/100`
                    : '--',
                subtitle: vi
                  ? 'Trung bình các phiên đã chấm'
                  : 'Average across graded sessions',
                badge:
                  summary.overall_speaking_score > 0 ? '• AI Score' : undefined,
                badgeTone: 'neutral',
                icon: Award,
                tone: 'indigo',
              },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-2 shadow-xs">
            {learningIssues.length > 0 && (
              <button
                type="button"
                onClick={() => handleSelectSubTab('ISSUES')}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  activeSubTab === 'ISSUES'
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                <Sparkles size={14} />
                <span>
                  {vi ? 'Sửa lỗi cá nhân hóa' : 'Personalized Issues'}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    activeSubTab === 'ISSUES'
                      ? 'bg-white/20 text-white'
                      : 'bg-surface text-text-secondary border border-border/60'
                  }`}
                >
                  {learningIssues.length}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSelectSubTab('DUE')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'DUE'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                  : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
            >
              <Calendar size={14} />
              <span>{vi ? 'Bài nói cần ôn' : 'Due Tasks'}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  activeSubTab === 'DUE'
                    ? 'bg-white/20 text-white'
                    : 'bg-surface text-text-secondary border border-border/60'
                }`}
              >
                {dueExercises.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSubTab('WORDS')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'WORDS'
                  ? 'bg-amber-600 text-white shadow-sm shadow-amber-600/25'
                  : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
            >
              <Volume2 size={14} />
              <span>{vi ? 'Từ phát âm sai' : 'Mispronounced Words'}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  activeSubTab === 'WORDS'
                    ? 'bg-white/20 text-white'
                    : 'bg-surface text-text-secondary border border-border/60'
                }`}
              >
                {mispronouncedWords.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSubTab('PHONEMES')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'PHONEMES'
                  ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/25'
                  : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
            >
              <Layers size={14} />
              <span>{vi ? 'Lỗi âm vị IPA' : 'IPA Phonemes'}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  activeSubTab === 'PHONEMES'
                    ? 'bg-white/20 text-white'
                    : 'bg-surface text-text-secondary border border-border/60'
                }`}
              >
                {phonemeErrors.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSubTab('GRAMMAR')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'GRAMMAR'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                  : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
            >
              <AlertTriangle size={14} />
              <span>{vi ? 'Lỗi ngữ pháp khi nói' : 'Spoken Grammar'}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  activeSubTab === 'GRAMMAR'
                    ? 'bg-white/20 text-white'
                    : 'bg-surface text-text-secondary border border-border/60'
                }`}
              >
                {grammarErrors.length}
              </span>
            </button>

            {contextImprovements.length > 0 && (
              <button
                type="button"
                onClick={() => handleSelectSubTab('CONTEXT')}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  activeSubTab === 'CONTEXT'
                    ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/25'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                <Sparkles size={14} />
                <span>{vi ? 'Ngữ cảnh yếu' : 'Weak Contexts'}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    activeSubTab === 'CONTEXT'
                      ? 'bg-white/20 text-white'
                      : 'bg-surface text-text-secondary border border-border/60'
                  }`}
                >
                  {contextImprovements.length}
                </span>
              </button>
            )}
          </div>

          <div ref={contentRef} className="space-y-4">
            {isLoading && !data ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-surface py-16 space-y-3">
                <Loader2 size={28} className="animate-spin text-indigo-600" />
                <p className="text-xs font-medium text-text-secondary">
                  {vi
                    ? 'Đang tải dữ liệu sổ tay Luyện nói...'
                    : 'Loading speaking mistake vault...'}
                </p>
              </div>
            ) : (
              <>
                {activeSubTab === 'ISSUES' && learningIssues.length > 0 && (
                  <SpeakingLearningFeedback
                    issues={learningIssues}
                    pageSize={ISSUES_PAGE_SIZE}
                    renderSaveAction={(issue) =>
                      (issue.source_type || 'PRACTICE') === 'PRACTICE' &&
                      issue.attempt_id
                        ? actions.renderSaveButton(speakingIssueWordTarget(issue))
                        : null
                    }
                    onPractice={(issue) =>
                      navigate(
                        speakingPracticeHref(
                          issue.exercise_id,
                          issue.source_type,
                          issue.recommended_exercise_id,
                          issue.practice,
                          {
                            contextId: issue.context_id,
                            grammarKnowledgeId: issue.grammar_knowledge_id,
                            topicName: issue.exercise_title,
                          }
                        )
                      )
                    }
                  />
                )}

                {activeSubTab === 'DUE' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-2xs">
                      <p className="text-xs text-text-secondary">
                        {vi
                          ? 'Lịch nhắc lại ngắt quãng dựa trên SM-2: Điểm cao kéo dài khoảng cách ôn, điểm thấp kích hoạt ôn lại sớm.'
                          : 'SM-2 spaced schedule: high scores extend intervals, lower scores schedule earlier retries.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAllScheduled((prev) => !prev)
                          setSubTabPage(1)
                        }}
                        className="shrink-0 rounded-xl bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/15 transition cursor-pointer"
                      >
                        {showAllScheduled
                          ? vi
                            ? 'Chỉ xem bài đến hạn hôm nay'
                            : 'Show due today only'
                          : vi
                            ? `Xem tất cả bài có lịch (${allScheduledExercises.length})`
                            : `View all scheduled (${allScheduledExercises.length})`}
                      </button>
                    </div>

                    {displayedExercises.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 p-8 rounded-3xl bg-surface border border-border">
                        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                          <CheckCircle2 size={32} />
                        </div>
                        <h3 className="text-base font-bold text-text-primary">
                          {showAllScheduled
                            ? vi
                              ? 'Bạn chưa có bài nói nào trong danh sách Spaced Repetition'
                              : 'No speaking tasks in your SRS schedule yet'
                            : vi
                              ? 'Tuyệt vời! Không có bài nói nào đến hạn ôn tập hôm nay!'
                              : 'Great job! No speaking tasks due today!'}
                        </h3>
                        <p className="text-xs text-text-secondary max-w-md">
                          {vi
                            ? 'Khi bạn thực hành các bài tập nói trong khu vực Luyện nói, hệ thống sẽ tự động lập lịch lặp lại ngắt quãng để đảm bảo bạn nhớ lâu và hoàn thiện phát âm.'
                            : 'Completed speaking exercises are automatically scheduled here for spaced review.'}
                        </p>
                        <Button
                          onClick={() => navigate('/speaking')}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl gap-2 font-bold mt-2 cursor-pointer"
                        >
                          <Mic size={16} />
                          <span>
                            {vi ? 'Đến phòng Luyện nói' : 'Go to Speaking Studio'}
                          </span>
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                          {pagedExercises.items.map((ex) => {
                            const sourceBadge = speakingSourceBadge(ex.source_type, vi)
                            const sourceLink = speakingSourceLink(
                              ex.source_type,
                              ex.source_meta,
                              vi
                            )
                            const isExternal =
                              ex.source_type === 'EXAM' || ex.source_type === 'COURSE'
                            return (
                            <div
                              key={ex.srs_id}
                              className="group relative flex flex-col justify-between gap-4 overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-500/10"
                            >
                              <div className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#000,#000_1px,transparent_1px,transparent_8px)] dark:[background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />
                              <div
                                className={`pointer-events-none absolute top-8 right-0 h-20 w-2 rounded-l-md bg-gradient-to-b shadow-xs ${
                                  ex.is_due
                                    ? 'from-rose-500 to-pink-600'
                                    : 'from-indigo-500 to-blue-600'
                                }`}
                              />

                              <div className="relative z-10 space-y-3">
                                <div className="flex flex-wrap items-center gap-1.5 pr-2">
                                  <span
                                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black ${sourceBadge.className}`}
                                  >
                                    {sourceBadge.label}
                                  </span>
                                  <span className="rounded-full bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                    {ex.exercise_type}
                                  </span>
                                  <span className="rounded-full bg-surface-secondary border border-border/70 px-2 py-0.5 text-[10px] font-black text-text-secondary">
                                    {ex.cefr_level}
                                  </span>
                                  {ex.is_due ? (
                                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white shadow-xs">
                                      {vi ? 'Đến hạn' : 'Due'}
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-surface-secondary border border-border/70 px-2 py-0.5 text-[10px] font-bold text-text-tertiary">
                                      {vi
                                        ? `Chu kỳ ${ex.interval_days} ngày`
                                        : `${ex.interval_days}d interval`}
                                    </span>
                                  )}
                                </div>

                                <h4 className="font-black text-[15px] tracking-tight text-slate-900 dark:text-white leading-snug line-clamp-2">
                                  {ex.title}
                                </h4>

                                <div className="flex items-center gap-1.5">
                                  <div className="h-[2.5px] w-20 rounded-l-full bg-slate-900 dark:bg-slate-700" />
                                  <div className="h-[2.5px] w-6 -skew-x-25 rounded-xs bg-indigo-500" />
                                  <div className="h-[1px] flex-1 bg-border/40" />
                                </div>

                                {ex.prompt_text_en && (
                                  <p className="rounded-xl border border-indigo-500/15 border-l-[3px] border-l-indigo-500 bg-indigo-500/[0.05] dark:bg-indigo-950/30 px-3 py-2.5 text-xs text-text-secondary line-clamp-2 italic leading-relaxed">
                                    “{ex.prompt_text_en}”
                                  </p>
                                )}
                              </div>

                              <div className="relative z-10 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-tertiary">
                                  {ex.last_score != null && (
                                    <span className="font-semibold text-text-secondary">
                                      {vi ? 'Điểm gần nhất:' : 'Last score:'}{' '}
                                      <strong
                                        className={`font-black tabular-nums ${
                                          ex.last_score >= 75
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-amber-600 dark:text-amber-400'
                                        }`}
                                      >
                                        {ex.last_score}/100
                                      </strong>
                                    </span>
                                  )}
                                  <span>
                                    {vi ? 'Lần ôn đúng:' : 'Reps:'}{' '}
                                    <strong className="font-black text-text-primary tabular-nums">
                                      {ex.repetitions}
                                    </strong>
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <div className="h-[2px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-700" />
                                  <div className="h-[2px] w-5 -skew-x-25 rounded-xs bg-indigo-500" />
                                  <div className="h-[1px] flex-1 bg-border/40" />
                                </div>

                                <div className="flex flex-col gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      navigate(
                                        speakingPracticeHref(
                                          ex.exercise_id,
                                          ex.source_type,
                                          ex.recommended_exercise_id,
                                          undefined,
                                          {
                                            contextId: ex.context_id,
                                            grammarKnowledgeId: ex.grammar_knowledge_id,
                                            exerciseType: ex.exercise_type,
                                            topicName: ex.title,
                                          }
                                        )
                                      )
                                    }
                                    className="w-full h-9 bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white font-black text-xs rounded-xl gap-1.5 cursor-pointer shadow-md shadow-indigo-900/20"
                                  >
                                    <Mic size={13} />
                                    <span>
                                      {isExternal
                                        ? vi
                                          ? 'Luyện bài tương tự'
                                          : 'Practice similar task'
                                        : vi
                                          ? 'Luyện nói lại'
                                          : 'Practice again'}
                                    </span>
                                  </Button>
                                  {sourceLink && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => navigate(sourceLink.href)}
                                      className="w-full h-8 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                                    >
                                      <span>{sourceLink.label}</span>
                                      <ExternalLink size={12} />
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          )})}
                        </div>

                        <Pagination
                          currentPage={pagedExercises.safePage}
                          totalPages={pagedExercises.totalPages}
                          itemsPerPage={DUE_PAGE_SIZE}
                          totalItems={displayedExercises.length}
                          itemLabel={vi ? 'bài nói' : 'tasks'}
                          onPageChange={handlePageChange}
                        />
                      </>
                    )}
                  </div>
                )}

                {activeSubTab === 'WORDS' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-2xs">
                      <p className="text-xs text-text-secondary">
                        {vi
                          ? 'Tổng hợp các từ bạn từng phát âm chưa chuẩn trong các bài nói gần nhất. Bấm loa để nghe mẫu US bản ngữ.'
                          : 'Words mispronounced in recent speaking sessions. Tap the speaker icon to hear native US pronunciation.'}
                      </p>
                      <div className="relative w-full sm:w-64 shrink-0">
                        <Search
                          size={14}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
                        />
                        <input
                          type="text"
                          placeholder={
                            vi
                              ? 'Tìm từ phát âm sai...'
                              : 'Search mispronounced words...'
                          }
                          value={wordSearch}
                          onChange={(event) => {
                            setWordSearch(event.target.value)
                            setSubTabPage(1)
                          }}
                          className="h-9 w-full rounded-xl border border-border bg-surface-secondary/70 pl-9 pr-8 text-xs text-text-primary placeholder:text-text-tertiary focus:border-indigo-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                        />
                        {wordSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setWordSearch('')
                              setSubTabPage(1)
                            }}
                            aria-label={vi ? 'Xóa tìm kiếm' : 'Clear search'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-tertiary hover:text-text-primary cursor-pointer"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {filteredWords.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 p-8 rounded-3xl bg-surface border border-border">
                        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          <CheckCircle2 size={32} />
                        </div>
                        <h3 className="text-base font-bold text-text-primary">
                          {wordSearch
                            ? vi
                              ? 'Không tìm thấy từ phù hợp'
                              : 'No matching words found'
                            : vi
                              ? 'Chưa ghi nhận từ phát âm sai'
                              : 'No mispronounced words recorded'}
                        </h3>
                        <p className="text-xs text-text-secondary max-w-md">
                          {vi
                            ? 'Khi bạn nói chưa chuẩn một từ trong bài tập, AI sẽ tự động ghi nhận tại đây kèm theo phiên âm đối chiếu.'
                            : 'Words needing pronunciation work will appear here with phonetic comparisons.'}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                          {pagedWords.items.map((item, idx) => {
                            const isPracticeWord =
                              (item.source_type || 'PRACTICE') === 'PRACTICE' &&
                              Boolean(item.last_attempt_id)
                            const sourceBadge = speakingSourceBadge(
                              item.source_type,
                              vi
                            )
                            const sourceLink = speakingSourceLink(
                              item.source_type,
                              item.source_meta,
                              vi
                            )
                            return (
                            <div
                              key={`${item.word}-${pagedWords.safePage}-${idx}`}
                              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card p-5 space-y-3.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/10"
                            >
                              <div className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#000,#000_1px,transparent_1px,transparent_8px)] dark:[background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />
                              <div className="pointer-events-none absolute top-8 right-0 h-16 w-2 rounded-l-md bg-gradient-to-b from-amber-500 to-orange-600 shadow-xs" />

                              <div className="relative z-10 space-y-3">
                                <div className="flex items-center justify-between gap-2 pr-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="truncate text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                      {item.word}
                                    </span>
                                    {isPracticeWord
                                      ? actions.renderSaveButton({
                                          attempt_id: item.last_attempt_id || '',
                                          turn_number: item.last_turn_number ?? 0,
                                          word: item.word,
                                        })
                                      : null}
                                    <button
                                      type="button"
                                      onClick={() => handlePlayWord(item.word)}
                                      className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                                        playingWord === item.word
                                          ? 'bg-indigo-600 text-white animate-pulse'
                                          : 'bg-surface-secondary text-text-secondary hover:bg-indigo-500/10 hover:text-indigo-600'
                                      }`}
                                      title={
                                        vi
                                          ? 'Nghe phát âm chuẩn US'
                                          : 'Listen to US pronunciation'
                                      }
                                    >
                                      <Volume2 size={14} />
                                    </button>
                                  </div>

                                  <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-black uppercase">
                                    {vi ? `Sai ${item.count} lần` : `${item.count}x`}
                                  </span>
                                </div>

                                {(item.source_type === 'EXAM' ||
                                  item.source_type === 'COURSE') && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${sourceBadge.className}`}
                                    >
                                      {sourceBadge.label}
                                    </span>
                                  </div>
                                )}

                                <div className="flex items-center gap-1.5">
                                  <div className="h-[2.5px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-700" />
                                  <div className="h-[2.5px] w-5 -skew-x-25 rounded-xs bg-amber-500" />
                                  <div className="h-[1px] flex-1 bg-border/40" />
                                </div>

                                <div className="space-y-1.5 text-xs">
                                  {item.phonetic_expected && (
                                    <div className="flex items-center gap-2 text-text-secondary">
                                      <span className="text-text-tertiary">
                                        {vi ? 'Chuẩn:' : 'Expected:'}
                                      </span>
                                      <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                                        {item.phonetic_expected}
                                      </span>
                                    </div>
                                  )}
                                  {item.phonetic_actual && (
                                    <div className="flex items-center gap-2 text-text-secondary">
                                      <span className="text-text-tertiary">
                                        {vi ? 'Bạn đọc:' : 'You said:'}
                                      </span>
                                      <span className="font-mono text-rose-500 font-bold line-through">
                                        {item.phonetic_actual}
                                      </span>
                                    </div>
                                  )}
                                  {item.last_exercise_title && (
                                    <p className="text-[11px] text-text-tertiary truncate">
                                      {vi ? 'Bài:' : 'Task:'}{' '}
                                      {item.last_exercise_title}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="relative z-10 pt-2.5 border-t border-border/50 flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => navigate('/practice/ipa')}
                                  className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  <span>
                                    {vi
                                      ? 'Luyện trong Bảng IPA'
                                      : 'Practice in IPA Chart'}
                                  </span>
                                  <ChevronRight size={12} />
                                </button>
                                {sourceLink && (
                                  <button
                                    type="button"
                                    onClick={() => navigate(sourceLink.href)}
                                    className="text-[11px] font-bold text-text-secondary hover:text-text-primary flex items-center gap-1 cursor-pointer"
                                  >
                                    <span>{sourceLink.label}</span>
                                    <ExternalLink size={11} />
                                  </button>
                                )}
                              </div>
                            </div>
                          )})}
                        </div>

                        <Pagination
                          currentPage={pagedWords.safePage}
                          totalPages={pagedWords.totalPages}
                          itemsPerPage={WORDS_PAGE_SIZE}
                          totalItems={filteredWords.length}
                          itemLabel={vi ? 'từ' : 'words'}
                          onPageChange={handlePageChange}
                        />
                      </>
                    )}
                  </div>
                )}

                {activeSubTab === 'PHONEMES' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-2xs">
                      <p className="text-xs text-text-secondary">
                        {vi
                          ? 'Các âm vị IPA học viên hay bị lệch hoặc chưa thuần thục theo hồ sơ năng lực 44 âm.'
                          : 'IPA phonemes that need additional mastery across the 44-sound profile.'}
                      </p>
                      <Button
                        onClick={() => navigate('/practice/ipa')}
                        variant="outline"
                        size="sm"
                        className="rounded-xl text-xs gap-1.5 cursor-pointer font-bold border-purple-500/30 text-purple-600 dark:text-purple-400"
                      >
                        <span>
                          {vi ? 'Mở Bảng 44 âm IPA' : 'Open 44 IPA Chart'}
                        </span>
                        <ExternalLink size={12} />
                      </Button>
                    </div>

                    {phonemeErrors.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 p-8 rounded-3xl bg-surface border border-border">
                        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                          <CheckCircle2 size={32} />
                        </div>
                        <h3 className="text-base font-bold text-text-primary">
                          {vi
                            ? 'Tuyệt vời! Không phát hiện lỗi âm vị cố hữu'
                            : 'Great! No persistent phoneme issues detected'}
                        </h3>
                        <p className="text-xs text-text-secondary max-w-md">
                          {vi
                            ? 'Năng lực phát âm các nguyên âm và phụ âm IPA của bạn đang duy trì ở mức tốt.'
                            : 'Your vowel and consonant pronunciation accuracy is looking solid.'}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                          {pagedPhonemes.items.map((pe, idx) => (
                            <div
                              key={`${pe.phoneme}-${pagedPhonemes.safePage}-${idx}`}
                              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card p-5 space-y-3.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-500/10"
                            >
                              <div className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#000,#000_1px,transparent_1px,transparent_8px)] dark:[background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />
                              <div className="pointer-events-none absolute top-8 right-0 h-16 w-2 rounded-l-md bg-gradient-to-b from-purple-500 to-indigo-600 shadow-xs" />

                              <div className="relative z-10 space-y-3">
                                <div className="flex items-center justify-between gap-2 pr-2">
                                  <div className="flex items-center gap-2.5">
                                    <span className="w-11 h-11 rounded-2xl bg-purple-500/12 text-purple-600 dark:text-purple-400 font-mono font-black text-xl flex items-center justify-center border border-purple-500/25">
                                      {pe.phoneme}
                                    </span>
                                    <div>
                                      <h4 className="font-black text-sm text-slate-900 dark:text-white">
                                        {vi
                                          ? `Âm vị ${pe.phoneme}`
                                          : `Phoneme ${pe.phoneme}`}
                                      </h4>
                                      <span className="text-[11px] text-text-tertiary">
                                        {vi
                                          ? `Lỗi phát âm: ${pe.speaking_error_count} lần`
                                          : `Errors: ${pe.speaking_error_count}`}
                                      </span>
                                    </div>
                                  </div>

                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase ${
                                      pe.status === 'CRITICAL'
                                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                                    }`}
                                  >
                                    {pe.status === 'CRITICAL'
                                      ? vi
                                        ? 'Báo động'
                                        : 'Critical'
                                      : vi
                                        ? 'Cần rèn'
                                        : 'Needs work'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <div className="h-[2.5px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-700" />
                                  <div className="h-[2.5px] w-5 -skew-x-25 rounded-xs bg-purple-500" />
                                  <div className="h-[1px] flex-1 bg-border/40" />
                                </div>

                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-text-tertiary">
                                      {vi ? 'Độ thành thục:' : 'Mastery:'}
                                    </span>
                                    <span className="font-black text-text-primary tabular-nums">
                                      {pe.mastery_score}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full transition-all"
                                      style={{
                                        width: `${Math.max(5, pe.mastery_score)}%`,
                                      }}
                                    />
                                  </div>
                                </div>

                                {pe.top_substitution && (
                                  <div className="p-2.5 rounded-xl bg-surface-secondary text-xs text-text-secondary flex items-start gap-1.5">
                                    <AlertTriangle
                                      size={14}
                                      className="text-amber-500 shrink-0 mt-0.5"
                                    />
                                    <span>
                                      {vi
                                        ? 'Hay nhầm lẫn thành: '
                                        : 'Often substituted with: '}
                                      <strong className="font-mono text-text-primary">
                                        {pe.top_substitution}
                                      </strong>
                                    </span>
                                  </div>
                                )}
                              </div>

                              <Button
                                onClick={() => navigate('/practice/ipa')}
                                variant="outline"
                                size="sm"
                                className="relative z-10 w-full h-9 rounded-xl border-purple-500/30 hover:bg-purple-500/10 text-xs font-black text-purple-700 dark:text-purple-300 gap-1 cursor-pointer"
                              >
                                <span>
                                  {vi
                                    ? `Luyện âm ${pe.phoneme} ngay`
                                    : `Practice ${pe.phoneme}`}
                                </span>
                                <ArrowRight size={12} />
                              </Button>
                            </div>
                          ))}
                        </div>

                        <Pagination
                          currentPage={pagedPhonemes.safePage}
                          totalPages={pagedPhonemes.totalPages}
                          itemsPerPage={PHONEMES_PAGE_SIZE}
                          totalItems={phonemeErrors.length}
                          itemLabel={vi ? 'âm vị' : 'phonemes'}
                          onPageChange={handlePageChange}
                        />
                      </>
                    )}
                  </div>
                )}

                {activeSubTab === 'GRAMMAR' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-border bg-surface px-4 py-3 shadow-2xs">
                      <p className="text-xs text-text-secondary">
                        {vi
                          ? 'Các lỗi ngữ pháp trong lời nói tự nhiên của bạn được AI phát hiện kèm phương án chỉnh sửa chuẩn xác.'
                          : 'Spoken grammar issues detected by AI with corrected phrasing and rules.'}
                      </p>
                    </div>

                    {grammarErrors.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 p-8 rounded-3xl bg-surface border border-border">
                        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          <CheckCircle2 size={32} />
                        </div>
                        <h3 className="text-base font-bold text-text-primary">
                          {vi
                            ? 'Không ghi nhận lỗi ngữ pháp nói nghiêm trọng!'
                            : 'No major spoken grammar errors recorded!'}
                        </h3>
                        <p className="text-xs text-text-secondary max-w-md">
                          {vi
                            ? 'Cấu trúc câu và ngữ pháp trong các bài nói gần đây của bạn được áp dụng chính xác và tự nhiên.'
                            : 'Your sentence structures in recent speaking exercises are accurate and natural.'}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                          {pagedGrammar.items.map((ge, idx) => {
                            const isPracticeGrammar =
                              (ge.source_type || 'PRACTICE') === 'PRACTICE' &&
                              Boolean(ge.attempt_id)
                            const sourceBadge = speakingSourceBadge(
                              ge.source_type,
                              vi
                            )
                            const sourceLink = speakingSourceLink(
                              ge.source_type,
                              ge.source_meta,
                              vi
                            )
                            return (
                            <div
                              key={`grammar-err-${pagedGrammar.safePage}-${idx}`}
                              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card p-5 space-y-3.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10"
                            >
                              <div className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#000,#000_1px,transparent_1px,transparent_8px)] dark:[background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />
                              <div className="pointer-events-none absolute top-8 right-0 h-20 w-2 rounded-l-md bg-gradient-to-b from-blue-500 to-indigo-600 shadow-xs" />

                              <div className="relative z-10 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 pr-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {(ge.source_type === 'EXAM' ||
                                      ge.source_type === 'COURSE') && (
                                      <span
                                        className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${sourceBadge.className}`}
                                      >
                                        {sourceBadge.label}
                                      </span>
                                    )}
                                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-700 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider">
                                      {ge.error_category}
                                    </span>
                                  </div>
                                  {ge.exercise_title && (
                                    <span className="text-[11px] text-text-tertiary truncate">
                                      {vi ? 'Bài:' : 'Task:'}{' '}
                                      {ge.exercise_title}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <div className="h-[2.5px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-700" />
                                  <div className="h-[2.5px] w-5 -skew-x-25 rounded-xs bg-blue-500" />
                                  <div className="h-[1px] flex-1 bg-border/40" />
                                </div>

                                <div className="space-y-2">
                                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs space-y-1">
                                    <span className="text-[10px] font-black uppercase text-rose-600 dark:text-rose-400">
                                      {vi ? 'Câu bạn nói:' : 'You said:'}
                                    </span>
                                    <p className="font-semibold text-rose-700 dark:text-rose-300">
                                      “{ge.original_phrase}”
                                    </p>
                                  </div>

                                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1">
                                    <span className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                      <Sparkles size={11} />
                                      <span>
                                        {vi ? 'Câu sửa mẫu:' : 'Suggested:'}
                                      </span>
                                    </span>
                                    <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                                      “{ge.corrected_phrase}”
                                    </p>
                                  </div>
                                </div>

                                {ge.rule_violated_vi && (
                                  <p className="text-xs text-text-secondary leading-relaxed bg-surface-secondary/70 p-3 rounded-xl border border-border/70">
                                    <strong className="text-text-primary">
                                      {vi ? 'Quy tắc cần nhớ:' : 'Rule:'}
                                    </strong>{' '}
                                    {ge.rule_violated_vi}
                                  </p>
                                )}
                              </div>

                              <div className="relative z-10 pt-2 border-t border-border/50">
                                {isPracticeGrammar ? (
                                  <SpeakingGrammarActions
                                    attemptId={ge.attempt_id}
                                    issue={{
                                      turn_number: ge.turn_number ?? 0,
                                      category: ge.error_category,
                                      original: ge.original_phrase,
                                      corrected: ge.corrected_phrase,
                                    }}
                                  />
                                ) : (
                                  <div className="flex flex-col gap-2">
                                    {(ge.context_id || ge.grammar_knowledge_id || ge.error_category) && (
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          const matchedGrammar = resolveTargetGrammarTopic(grammarTopics, {
                                            grammarKnowledgeId: ge.grammar_knowledge_id,
                                            topicName: ge.error_category,
                                          })
                                          if (matchedGrammar && matchedGrammar.is_unlocked === false) {
                                            toast.warning(buildLockedGrammarUnlockMessage(matchedGrammar, vi))
                                            return
                                          }
                                          const query = new URLSearchParams()
                                          if (ge.context_id) query.set('context_id', ge.context_id)
                                          if (ge.grammar_knowledge_id) query.set('grammar_knowledge_id', ge.grammar_knowledge_id)
                                          if (ge.error_category) query.set('topic_name', ge.error_category)
                                          const qs = query.toString()
                                          navigate(qs ? `/grammar?${qs}` : '/grammar')
                                        }}
                                        className="w-full h-8 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white text-xs font-bold gap-1.5 cursor-pointer"
                                      >
                                        <span>{vi ? 'Luyện đề ngữ pháp' : 'Practice grammar'}</span>
                                        <ArrowRight size={12} />
                                      </Button>
                                    )}
                                    {sourceLink && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => navigate(sourceLink.href)}
                                        className="w-full h-8 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                                      >
                                        <span>{sourceLink.label}</span>
                                        <ExternalLink size={12} />
                                      </Button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )})}
                        </div>

                        <Pagination
                          currentPage={pagedGrammar.safePage}
                          totalPages={pagedGrammar.totalPages}
                          itemsPerPage={GRAMMAR_PAGE_SIZE}
                          totalItems={grammarErrors.length}
                          itemLabel={vi ? 'lỗi ngữ pháp' : 'grammar issues'}
                          onPageChange={handlePageChange}
                        />
                      </>
                    )}
                  </div>
                )}

                {activeSubTab === 'CONTEXT' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-border bg-surface px-4 py-3 shadow-2xs">
                      <p className="text-xs text-text-secondary">
                        {vi
                          ? 'Các ngữ cảnh giao tiếp mà kết quả phản xạ và điểm nói của bạn còn dưới mức tối ưu (dưới 75 điểm).'
                          : 'Speaking contexts where your average score is still below 75/100.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {pagedContexts.items.map((ci) => (
                        <div
                          key={ci.context_id}
                          className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card p-5 space-y-3.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-sky-500/50 hover:shadow-xl hover:shadow-sky-500/10"
                        >
                          <div className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#000,#000_1px,transparent_1px,transparent_8px)] dark:[background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />
                          <div className="pointer-events-none absolute top-8 right-0 h-16 w-2 rounded-l-md bg-gradient-to-b from-sky-500 to-indigo-600 shadow-xs" />

                          <div className="relative z-10 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 pr-2">
                              <h4 className="font-black text-[15px] text-slate-900 dark:text-white tracking-tight">
                                {ci.context_name}
                              </h4>
                              <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-black tabular-nums">
                                {ci.avg_score}/100
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <div className="h-[2.5px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-700" />
                              <div className="h-[2.5px] w-5 -skew-x-25 rounded-xs bg-sky-500" />
                              <div className="h-[1px] flex-1 bg-border/40" />
                            </div>

                            <p className="text-xs text-text-secondary leading-relaxed">
                              {vi
                                ? `Đã thực hành ${ci.attempts} lượt. Cần trau dồi thêm từ vựng và câu phản xạ theo ngữ cảnh này.`
                                : `Practiced ${ci.attempts} turns. Review expressions and vocabulary for this context.`}
                            </p>
                          </div>

                          <Button
                            onClick={() => {
                              const query = new URLSearchParams()
                              if (ci.context_id) query.set('context_id', ci.context_id)
                              if (ci.context_name) query.set('topic_name', ci.context_name)
                              const qs = query.toString()
                              navigate(qs ? `/speaking?${qs}` : '/speaking')
                            }}
                            size="sm"
                            className="relative z-10 w-full h-9 bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white rounded-xl text-xs font-black gap-1 cursor-pointer shadow-md shadow-indigo-900/20"
                          >
                            <span>
                              {vi ? 'Luyện chủ đề này' : 'Practice topic'}
                            </span>
                            <ArrowRight size={12} />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <Pagination
                      currentPage={pagedContexts.safePage}
                      totalPages={pagedContexts.totalPages}
                      itemsPerPage={CONTEXT_PAGE_SIZE}
                      totalItems={contextImprovements.length}
                      itemLabel={vi ? 'ngữ cảnh' : 'contexts'}
                      onPageChange={handlePageChange}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </SpeakingVocabularySaving>
  )
}
