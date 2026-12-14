// Danh sách bài tập luyện nói Speaking theo dạng bài và cấp độ.
'use client'

import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, Mic, Volume2, Play, MessageSquare, Image as ImageIcon, HelpCircle, Sparkles } from 'lucide-react'
import { Pagination } from '@/components/pagination'
import { PracticeFilterBar } from '@/features/practice/components/practice.filter.bar'
import { PracticeModeCards, type PracticeModeItem, type PracticeModeTone } from '@/features/practice/components/practice.mode.cards'
import {
  matchesPracticeContext,
  usePracticeContextsQuery,
} from '@/features/practice/components/practice.context.select'
import { matchesPracticeGrammar } from '@/features/practice/components/practice.grammar.select'
import { practiceDifficultyLabel } from '@/features/practice/lib/practice-difficulty'
import type { SpeakingExercise } from '@/features/practice/types/speaking'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface SpeakingExerciseListProps {
  embedded?: boolean
  exercises: SpeakingExercise[]
  initialContextId?: string
  initialGrammarId?: string
  initialTypeFilter?: string
  onUrlFiltersChange?: (patch: {
    context_id?: string | null
    grammar_knowledge_id?: string | null
    exercise_type?: string | null
    topic_name?: string | null
  }) => void
  onSelectExercise: (exercise: SpeakingExercise) => void
  onBack: () => void
}

export function SpeakingExerciseList({
  exercises,
  initialContextId = '',
  initialGrammarId = '',
  initialTypeFilter = '',
  onUrlFiltersChange,
  onSelectExercise,
  onBack,
  embedded = false,
}: SpeakingExerciseListProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language.toLowerCase().startsWith('vi')

  const [searchQuery, setSearchQuery] = useState('')
  const [localContextFilter, setLocalContextFilter] = useState(initialContextId)
  const [localGrammarFilter, setLocalGrammarFilter] = useState(initialGrammarId)
  const [localTypeFilter, setLocalTypeFilter] = useState<string>(initialTypeFilter)
  const [prevInitialType, setPrevInitialType] = useState(initialTypeFilter)
  const [levelFilters, setLevelFilters] = useState<string[]>([])
  const [cefrFilters, setCefrFilters] = useState<string[]>([])
  const { data: allContexts = [] } = usePracticeContextsQuery({ domain: 'SPEAKING' })

  const PAGE_SIZE = 9
  const [currentPage, setCurrentPage] = useState(1)

  if (prevInitialType !== initialTypeFilter) {
    setPrevInitialType(initialTypeFilter)
    setLocalTypeFilter(initialTypeFilter)
    setCurrentPage(1)
  }

  const contextFilter = onUrlFiltersChange ? initialContextId : localContextFilter
  const grammarFilter = onUrlFiltersChange ? initialGrammarId : localGrammarFilter
  const typeFilter = localTypeFilter

  const typeLabels: Record<string, string> = useMemo(
    () => ({
      READ_ALOUD: isVietnamese ? 'Đọc to' : 'Read Aloud',
      DESCRIBE_PICTURE: isVietnamese ? 'Mô tả tranh' : 'Describe Picture',
      SHORT_DIALOGUE: isVietnamese ? 'Hội thoại ngắn' : 'Short Dialogue',
      ANSWER_QUESTION: isVietnamese ? 'Trả lời câu hỏi' : 'Answer Question',
      OPINION_RESPONSE: isVietnamese ? 'Trình bày quan điểm' : 'Express Opinion',
      TOPIC: isVietnamese ? 'Chủ đề' : 'Topic',
      RESPOND_SITUATION: isVietnamese ? 'Phản hồi' : 'Respond',
      PRONUNCIATION: isVietnamese ? 'Phát âm' : 'Pronunciation',
      SHADOWING: isVietnamese ? 'Bắt chước' : 'Shadowing',
      REPEAT_AFTER_AUDIO: isVietnamese ? 'Nghe và nhắc lại' : 'Listen & Repeat',
      SHADOW_SPEAKING: isVietnamese ? 'Luyện nói đuổi' : 'Shadow Speaking',
    }),
    [isVietnamese],
  )

  const contextGrammarExercises = useMemo(() => {
    return exercises.filter((ex) => {
      if (
        contextFilter &&
        (allContexts.length > 0 || contextFilter !== initialContextId) &&
        !matchesPracticeContext(
          ex as Parameters<typeof matchesPracticeContext>[0],
          contextFilter,
          allContexts,
        )
      ) {
        return false
      }
      if (grammarFilter && !matchesPracticeGrammar(ex, grammarFilter)) {
        return false
      }
      return true
    })
  }, [exercises, contextFilter, initialContextId, allContexts, grammarFilter])

  const speakingModeItems = useMemo<PracticeModeItem<string>[]>(() => {
    const descMap: Record<string, { vi: string; en: string; icon: typeof Mic; tone: PracticeModeTone }> = {
      READ_ALOUD: { vi: 'Đọc to đoạn văn chuẩn phát âm, trọng âm và ngữ điệu tự nhiên.', en: 'Read passages aloud with clear pronunciation and intonation.', icon: Volume2, tone: 'indigo' },
      DESCRIBE_PICTURE: { vi: 'Quan sát hình ảnh và mô tả chi tiết bối cảnh, hành động.', en: 'Describe scenes, people, and actions shown in a photograph.', icon: ImageIcon, tone: 'emerald' },
      SHORT_DIALOGUE: { vi: 'Thực hành hội thoại ngắn tương tác trực tiếp với AI theo tình huống.', en: 'Practice short interactive dialogues with AI in real scenarios.', icon: MessageSquare, tone: 'teal' },
      ANSWER_QUESTION: { vi: 'Nghe câu hỏi và phản xạ trả lời nhanh, rõ ý trong thời gian quy định.', en: 'Respond clearly and concisely to timed interview questions.', icon: HelpCircle, tone: 'amber' },
      OPINION_RESPONSE: { vi: 'Trình bày và bảo vệ quan điểm cá nhân mạch lạc, thuyết phục.', en: 'Express and support your opinion clearly on a given topic.', icon: Sparkles, tone: 'violet' },
      TOPIC: { vi: 'Nói tự do theo chủ đề quen thuộc và nhận chấm điểm phát âm AI.', en: 'Speak freely on a topic and receive AI pronunciation feedback.', icon: Mic, tone: 'rose' },
      RESPOND_SITUATION: { vi: 'Xử lý tình huống giao tiếp thực tế với cách diễn đạt tự nhiên.', en: 'Respond naturally to everyday workplace and life situations.', icon: MessageSquare, tone: 'teal' },
      PRONUNCIATION: { vi: 'Luyện chuẩn từng âm vị và nhận phân tích phát âm chi tiết.', en: 'Drill tricky phonemes with detailed pronunciation scoring.', icon: Volume2, tone: 'amber' },
      SHADOWING: { vi: 'Nghe và nói đuổi theo giọng mẫu để cải thiện nhịp điệu nói.', en: 'Shadow native audio to boost rhythm and speaking fluency.', icon: Mic, tone: 'violet' },
      REPEAT_AFTER_AUDIO: { vi: 'Nghe câu mẫu và lặp lại chuẩn ngữ âm, nhấn trọng âm tự nhiên.', en: 'Listen to model audio and repeat with accurate pronunciation.', icon: Volume2, tone: 'emerald' },
      SHADOW_SPEAKING: { vi: 'Nói đuổi theo nhịp người bản xứ để tăng độ trôi chảy và ngữ điệu.', en: 'Shadow native speech to strengthen rhythm and fluency.', icon: Mic, tone: 'violet' },
    }
    const orderedTypes = [
      ...Object.keys(typeLabels),
      ...Array.from(new Set(contextGrammarExercises.map((ex) => ex.exercise_type).filter(Boolean))).filter(
        (type) => !(type in typeLabels),
      ),
    ]
    const items: PracticeModeItem<string>[] = []
    const tones: PracticeModeTone[] = ['indigo', 'emerald', 'teal', 'amber', 'violet', 'rose']
    let idx = 0
    for (const type of orderedTypes) {
      const count = contextGrammarExercises.filter((ex) => ex.exercise_type === type).length
      if (count === 0) continue
      const label = typeLabels[type] || type
      const meta = descMap[type]
      items.push({
        id: type,
        label,
        eyebrow: isVietnamese ? 'Luyện nói AI' : 'AI Speaking',
        tag: label,
        description: meta
          ? isVietnamese
            ? meta.vi
            : meta.en
          : isVietnamese
            ? 'Luyện kỹ năng nói theo chủ đề và nhận đánh giá AI chi tiết.'
            : 'Practice speaking with detailed AI pronunciation feedback.',
        icon: meta ? meta.icon : Mic,
        tone: idx === 0 ? 'indigo' : meta ? meta.tone : tones[idx % tones.length],
        count,
      })
      idx += 1
    }
    return items
  }, [contextGrammarExercises, isVietnamese, typeLabels])

  const activeType = useMemo(() => {
    if (typeFilter && speakingModeItems.some((item) => item.id === typeFilter)) {
      return typeFilter
    }
    return speakingModeItems[0]?.id ?? ''
  }, [typeFilter, speakingModeItems])

  const filteredExercises = useMemo(() => {
    return contextGrammarExercises.filter((ex) => {
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase()
        const matchesSearch =
          ex.title.toLowerCase().includes(query) ||
          ex.title_vi?.toLowerCase().includes(query) ||
          ex.topic_name?.toLowerCase().includes(query)
        if (!matchesSearch) return false
      }
      if (activeType && ex.exercise_type !== activeType) return false
      if (levelFilters.length > 0 && !levelFilters.includes(ex.difficulty_level || 'MEDIUM')) return false
      if (cefrFilters.length > 0 && !cefrFilters.includes(ex.cefr_level || '')) return false
      return true
    })
  }, [contextGrammarExercises, searchQuery, activeType, levelFilters, cefrFilters])

  const totalPages = Math.max(1, Math.ceil(filteredExercises.length / PAGE_SIZE))
  const page = Math.min(currentPage, totalPages)

  const paginatedExercises = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredExercises.slice(start, start + PAGE_SIZE)
  }, [filteredExercises, page])

  const hasActiveFilters = Boolean(
    searchQuery.trim() || contextFilter || grammarFilter || levelFilters.length > 0 || cefrFilters.length > 0,
  )

  return (
    <section className={embedded ? '' : 'w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8'}>
      {!embedded && (
        <button
          onClick={onBack}
          className="mb-6 flex items-center gap-2 text-[14px] text-text-secondary hover:text-primary"
        >
          <ArrowLeft size={18} />
          {isVietnamese ? 'Quay lại' : 'Back'}
        </button>
      )}

      {!embedded && (
        <div className="mb-6">
          <h2 className="text-[24px] font-bold text-text-primary">
            {isVietnamese ? 'Danh sách bài nói' : 'Speaking exercises'}
          </h2>
          <p className="mt-1 text-[14px] text-text-secondary">
            {isVietnamese ? 'Luyện nói với các bài tập từ cơ bản đến nâng cao' : 'Practice speaking with exercises from basic to advanced'}
          </p>
        </div>
      )}

      <div className="mb-4 space-y-4">
        {speakingModeItems.length > 0 && (
          <PracticeModeCards
            items={speakingModeItems}
            activeId={activeType}
            isVi={isVietnamese}
            ariaLabel={isVietnamese ? 'Chế độ luyện nói Speaking' : 'Speaking practice modes'}
            onSelect={(val) => { setLocalTypeFilter(val); setCurrentPage(1) }}
          />
        )}

        <PracticeFilterBar
          isVietnamese={isVietnamese}
          searchValue={searchQuery}
          onSearchChange={(val) => { setSearchQuery(val); setCurrentPage(1) }}
          searchPlaceholder={isVietnamese ? 'Tìm kiếm bài nói...' : 'Search speaking exercises...'}
          contextId={contextFilter}
          onContextChange={(val) => {
            setLocalContextFilter(val)
            setCurrentPage(1)
            onUrlFiltersChange?.({ context_id: val || null, topic_name: null })
          }}
          contextDomain="SPEAKING"
          grammarId={grammarFilter}
          onGrammarChange={(val) => {
            setLocalGrammarFilter(val)
            setCurrentPage(1)
            onUrlFiltersChange?.({ grammar_knowledge_id: val || null })
          }}
          difficulty={{
            values: levelFilters,
            onValuesChange: (vals) => { setLevelFilters(vals); setCurrentPage(1) },
          }}
          cefr={{
            values: cefrFilters,
            onValuesChange: (vals) => { setCefrFilters(vals); setCurrentPage(1) },
          }}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={() => {
            setSearchQuery('')
            setLocalContextFilter('')
            setLocalGrammarFilter('')
            setLocalTypeFilter('')
            setLevelFilters([])
            setCefrFilters([])
            setCurrentPage(1)
            onUrlFiltersChange?.({ context_id: null, grammar_knowledge_id: null, exercise_type: null, topic_name: null })
          }}
        />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-[13px] font-medium text-text-secondary">
          {isVietnamese ? `Tổng cộng: ${filteredExercises.length} bài tập` : `Total: ${filteredExercises.length} exercises`}
        </p>
      </div>

      {filteredExercises.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-[14px] text-text-secondary">
            {isVietnamese ? 'Không tìm thấy bài tập phù hợp.' : 'No matching exercises found.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedExercises.map(exercise => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                onClick={() => onSelectExercise(exercise)}
                typeLabels={typeLabels}
                isVietnamese={isVietnamese}
              />
            ))}
          </div>

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={PAGE_SIZE}
            totalItems={filteredExercises.length}
            itemLabel={isVietnamese ? 'bài tập' : 'exercises'}
            className="mt-8"
          />
        </>
      )}
    </section>
  )
}

function ExerciseCard({
  exercise,
  onClick,
  typeLabels,
  isVietnamese,
}: {
  exercise: SpeakingExercise
  onClick: () => void
  typeLabels: Record<string, string>
  isVietnamese: boolean
}) {
  useUiLanguage()
  const displayTitle = isVietnamese ? (exercise.title_vi || exercise.title) : exercise.title
  const displayDescription = (isVietnamese ? (exercise.description_vi || exercise.description) : exercise.description) || (exercise.topic_name ? tUi('Chủ đề: {{v0}}', { v0: exercise.topic_name }) : tUi('Luyện kỹ năng nói tiếng Anh giao tiếp chuẩn quốc tế.'))
  const cefrLevel = exercise.cefr_level || 'B1'
  const typeLabel = typeLabels[exercise.exercise_type] || exercise.exercise_type

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
      className="group relative h-[270px] w-full cursor-pointer select-none overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-indigo-500/50 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/40 hover:shadow-indigo-500/10"
    >
      <div className="absolute top-0 left-0 z-20 flex flex-col justify-center rounded-br-[36px] bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-500 px-4 py-2.5 pr-7 shadow-xs">
        <span className="text-xs font-black tracking-wider uppercase text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] sm:text-sm">
          {tUi('BÀI NÓI')} {cefrLevel}
        </span>
        <span className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-100 sm:text-[11px] whitespace-nowrap">
          {typeLabel}
        </span>
      </div>

      <div className="relative z-10 space-y-1.5 pt-16 pr-16 pl-4 sm:pt-17 sm:pr-20 sm:pl-4.5">
        <h3 className="line-clamp-2 text-sm font-black leading-snug text-text-primary transition-colors duration-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 sm:text-[15px]">
          {displayTitle}
        </h3>
        <p className="line-clamp-2 text-[11px] leading-relaxed text-text-tertiary">
          {displayDescription}
        </p>
      </div>

      <svg
        className="pointer-events-none absolute right-0 bottom-0 z-10 h-[125px] w-[80%]"
        viewBox="0 0 300 120"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M 0 120 C 35 120 45 75 90 48 C 135 22 185 0 300 0 L 300 120 Z"
          className="fill-[#0c192c] dark:fill-[#07111e]"
        />
      </svg>

      <div className="absolute right-3.5 bottom-9 z-20 flex max-w-[70%] items-center justify-end gap-2.5">
        <div className="space-y-0.5 text-right text-[10px] font-semibold leading-tight text-slate-200/95 sm:text-[11px]">
          <div className="flex items-center justify-end gap-1.5">
            <span>{exercise.total_attempts !== undefined ? tUi('{{v0}} lượt làm', { v0: exercise.total_attempts }) : tUi('Phòng thu AI')}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5 text-indigo-400 font-bold">
            <span>{practiceDifficultyLabel(exercise.difficulty_level || 'MEDIUM', isVietnamese)} · {cefrLevel}</span>
          </div>
        </div>

        <div className="my-auto flex w-7 shrink-0 flex-col items-center justify-between gap-1.5 rounded-full bg-white py-2 shadow-md transition-all duration-300 group-hover:shadow-indigo-500/25 sm:w-7.5 dark:bg-slate-100">
          <Mic size={11} className="text-slate-900" />
          <Volume2 size={11} className="text-slate-900" />
          <Play size={11} className="fill-indigo-600 text-indigo-600 transition-transform duration-200 group-hover:scale-115" />
        </div>
      </div>


      <div className="absolute right-0 bottom-0 left-[62px] z-30 flex h-7 items-center rounded-tl-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-500 px-3 shadow-xs">
        <div className="flex w-full items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wide text-white">
          <span className="whitespace-nowrap">{exercise.topic_name || typeLabel}</span>
          <span className="text-indigo-100/60 shrink-0">|</span>
          <span className="whitespace-nowrap shrink-0">
            {isVietnamese ? 'CHẤM AI' : 'AI SCORE'}
          </span>
          <span className="text-indigo-100/60 shrink-0">|</span>
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap font-black">
            <span>{isVietnamese ? 'LUYỆN TẬP' : 'PRACTICE'}</span>
            <ArrowRight size={11} className="transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </div>
  )
}
