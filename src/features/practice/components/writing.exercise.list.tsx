// Danh sách bài tập Writing phân theo cấp độ CEFR và dạng bài thi.
'use client'

import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  PenTool,
  Image,
  Mail,
  Play,
} from 'lucide-react'
import { Pagination } from '@/components/pagination'
import { PracticeFilterBar } from '@/features/practice/components/practice.filter.bar'
import { PracticeModeCards, type PracticeModeItem, type PracticeModeTone } from '@/features/practice/components/practice.mode.cards'
import {
  matchesPracticeContext,
  usePracticeContextsQuery,
} from '@/features/practice/components/practice.context.select'
import { matchesPracticeGrammar } from '@/features/practice/components/practice.grammar.select'
import { resolvePracticeDifficulty, practiceDifficultyLabel } from '@/features/practice/lib/practice-difficulty'
import type { WritingExercise } from '@/features/practice/types/writing'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const ITEMS_PER_PAGE = 9
const WRITING_TYPE_ORDER = ['DESCRIBE_PICTURE', 'WRITE_EMAIL', 'EXPRESS_OPINION'] as const

interface WritingExerciseListProps {
  exercises: WritingExercise[]
  initialContextId?: string
  initialGrammarId?: string
  initialTypeFilter?: string
  onUrlFiltersChange?: (patch: {
    context_id?: string | null
    grammar_knowledge_id?: string | null
    exercise_type?: string | null
    topic_name?: string | null
  }) => void
  onSelectExercise: (exercise: WritingExercise) => void
  onBack: () => void
  embedded?: boolean
}

export function WritingExerciseList({
  exercises,
  initialContextId = '',
  initialGrammarId = '',
  initialTypeFilter = '',
  onUrlFiltersChange,
  onSelectExercise,
  onBack,
  embedded = false,
}: WritingExerciseListProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language.toLowerCase().startsWith('vi')

  const [searchQuery, setSearchQuery] = useState('')
  const [localContextFilter, setLocalContextFilter] = useState(initialContextId)
  const [localGrammarFilter, setLocalGrammarFilter] = useState(initialGrammarId)
  const [levelFilters, setLevelFilters] = useState<string[]>([])
  const [cefrFilters, setCefrFilters] = useState<string[]>([])
  const [localTypeFilter, setLocalTypeFilter] = useState<string>(initialTypeFilter)
  const [prevInitialType, setPrevInitialType] = useState(initialTypeFilter)
  const [page, setPage] = useState(1)
  const { data: allContexts = [] } = usePracticeContextsQuery({ domain: 'WRITING' })

  if (prevInitialType !== initialTypeFilter) {
    setPrevInitialType(initialTypeFilter)
    setLocalTypeFilter(initialTypeFilter)
    setPage(1)
  }

  const contextFilter = onUrlFiltersChange ? initialContextId : localContextFilter
  const grammarFilter = onUrlFiltersChange ? initialGrammarId : localGrammarFilter
  const typeFilter = localTypeFilter

  const contextGrammarExercises = useMemo(() => {
    return exercises.filter((ex) => {
      if (
        contextFilter &&
        (allContexts.length > 0 || contextFilter !== initialContextId) &&
        !matchesPracticeContext(ex, contextFilter, allContexts)
      ) {
        return false
      }
      if (grammarFilter && !matchesPracticeGrammar(ex, grammarFilter)) {
        return false
      }
      return true
    })
  }, [exercises, contextFilter, initialContextId, allContexts, grammarFilter])

  const availableTypes = useMemo(() => {
    const types = new Set<string>()
    contextGrammarExercises.forEach((ex) => {
      if (ex.exercise_type) types.add(ex.exercise_type)
    })
    return Array.from(types).sort((a, b) => {
      const idxA = WRITING_TYPE_ORDER.indexOf(a as (typeof WRITING_TYPE_ORDER)[number])
      const idxB = WRITING_TYPE_ORDER.indexOf(b as (typeof WRITING_TYPE_ORDER)[number])
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return a.localeCompare(b)
    })
  }, [contextGrammarExercises])

  const writingModeItems = useMemo<PracticeModeItem<string>[]>(() => {
    const meta: Record<string, { label: string; eyebrowVi: string; eyebrowEn: string; tag: string; descVi: string; descEn: string; icon: typeof FileText; tone: PracticeModeTone }> = {
      DESCRIBE_PICTURE: {
        label: 'TOEIC Part 1',
        eyebrowVi: 'Mô tả hình ảnh',
        eyebrowEn: 'Picture Sentence',
        tag: 'Part 1',
        descVi: 'Viết 1 câu hoàn chỉnh mô tả bức tranh sử dụng đúng từ khóa cho sẵn.',
        descEn: 'Write a sentence describing a picture using the given keywords.',
        icon: Image,
        tone: 'indigo',
      },
      WRITE_EMAIL: {
        label: 'TOEIC Part 2',
        eyebrowVi: 'Phản hồi Email',
        eyebrowEn: 'Email Response',
        tag: 'Part 2',
        descVi: 'Đọc yêu cầu công việc và viết email phản hồi chuyên nghiệp, đúng trọng tâm.',
        descEn: 'Read a written request and compose a clear, professional email reply.',
        icon: Mail,
        tone: 'emerald',
      },
      EXPRESS_OPINION: {
        label: 'TOEIC Part 3',
        eyebrowVi: 'Viết bài luận',
        eyebrowEn: 'Opinion Essay',
        tag: 'Part 3',
        descVi: 'Trình bày quan điểm kèm lập luận và ví dụ thuyết phục theo chủ đề.',
        descEn: 'Express and support your opinion with structured arguments and examples.',
        icon: PenTool,
        tone: 'amber',
      },
    }
    const items: PracticeModeItem<string>[] = []
    const fallbackTones: PracticeModeTone[] = ['indigo', 'emerald', 'amber', 'teal', 'violet', 'rose']
    availableTypes.forEach((key, idx) => {
      const m = meta[key]
      const count = contextGrammarExercises.filter((e) => e.exercise_type === key).length
      items.push({
        id: key,
        label: m ? m.label : key,
        eyebrow: m ? (isVietnamese ? m.eyebrowVi : m.eyebrowEn) : key,
        tag: m ? m.tag : key,
        description: m
          ? isVietnamese
            ? m.descVi
            : m.descEn
          : isVietnamese
            ? 'Luyện viết theo dạng bài chuyên sâu và nhận phản hồi AI.'
            : 'Practice this writing task type with detailed AI feedback.',
        icon: m ? m.icon : FileText,
        tone: idx === 0 ? 'indigo' : m ? m.tone : fallbackTones[idx % fallbackTones.length],
        count,
      })
    })
    return items
  }, [availableTypes, contextGrammarExercises, isVietnamese])

  const activeType = useMemo(() => {
    if (typeFilter && writingModeItems.some((item) => item.id === typeFilter)) {
      return typeFilter
    }
    return writingModeItems[0]?.id ?? ''
  }, [typeFilter, writingModeItems])

  const filteredExercises = useMemo(() => {
    return contextGrammarExercises.filter((ex) => {
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase()
        const matchesSearch =
          ex.title.toLowerCase().includes(query) ||
          ex.title_vi?.toLowerCase().includes(query) ||
          ex.description?.toLowerCase().includes(query) ||
          ex.topic_name?.toLowerCase().includes(query)
        if (!matchesSearch) return false
      }
      if (activeType && ex.exercise_type !== activeType) return false
      if (
        levelFilters.length > 0 &&
        !levelFilters.includes(resolvePracticeDifficulty(ex.difficulty_level, ex.writing_level, ex.cefr_level))
      ) {
        return false
      }
      if (cefrFilters.length > 0 && !cefrFilters.includes(ex.cefr_level || '')) return false
      return true
    })
  }, [contextGrammarExercises, searchQuery, activeType, levelFilters, cefrFilters])

  const totalPages = Math.max(1, Math.ceil(filteredExercises.length / ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const visibleExercises = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredExercises.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredExercises, currentPage])

  const hasActiveFilters = Boolean(
    searchQuery.trim() || contextFilter || grammarFilter || levelFilters.length > 0 || cefrFilters.length > 0,
  )

  return (
    <section className={embedded ? 'w-full' : 'w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8'}>
      {!embedded && (
        <button onClick={onBack} className="mb-6 flex items-center gap-2 text-[14px] text-text-secondary hover:text-primary">
          <ArrowLeft size={18} />
          {isVietnamese ? 'Quay lại' : 'Back'}
        </button>
      )}

      {!embedded && (
        <div className="mb-6">
          <h2 className="text-[24px] font-bold text-text-primary">
            {isVietnamese ? 'Danh sách bài viết' : 'Writing exercises'}
          </h2>
          <p className="mt-1 text-[14px] text-text-secondary">
            {isVietnamese ? 'Luyện viết với các bài tập từ cơ bản đến nâng cao' : 'Practice writing with exercises from basic to advanced'}
          </p>
        </div>
      )}

      <div className="mb-4 space-y-4">
        {writingModeItems.length > 0 && (
          <PracticeModeCards
            items={writingModeItems}
            activeId={activeType}
            isVi={isVietnamese}
            ariaLabel={isVietnamese ? 'Chế độ luyện viết Writing' : 'Writing practice modes'}
            onSelect={(val) => { setLocalTypeFilter(val); setPage(1) }}
          />
        )}

        <PracticeFilterBar
          isVietnamese={isVietnamese}
          searchValue={searchQuery}
          onSearchChange={(val) => { setSearchQuery(val); setPage(1) }}
          searchPlaceholder={isVietnamese ? 'Tìm kiếm bài viết...' : 'Search writing exercises...'}
          contextId={contextFilter}
          onContextChange={(val) => {
            setLocalContextFilter(val)
            setPage(1)
            onUrlFiltersChange?.({ context_id: val || null, topic_name: null })
          }}
          contextDomain="WRITING"
          grammarId={grammarFilter}
          onGrammarChange={(val) => {
            setLocalGrammarFilter(val)
            setPage(1)
            onUrlFiltersChange?.({ grammar_knowledge_id: val || null })
          }}
          difficulty={{
            values: levelFilters,
            onValuesChange: (vals) => { setLevelFilters(vals); setPage(1) },
          }}
          cefr={{
            values: cefrFilters,
            onValuesChange: (vals) => { setCefrFilters(vals); setPage(1) },
          }}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={() => {
            setSearchQuery('')
            setLocalContextFilter('')
            setLocalGrammarFilter('')
            setLocalTypeFilter('')
            setLevelFilters([])
            setCefrFilters([])
            setPage(1)
            onUrlFiltersChange?.({ context_id: null, grammar_knowledge_id: null, exercise_type: null, topic_name: null })
          }}
        />
      </div>

      <p className="mb-4 text-[13px] font-medium text-text-secondary">
        {isVietnamese ? `Tổng cộng: ${filteredExercises.length} bài tập` : `Total: ${filteredExercises.length} exercises`}
      </p>

      {filteredExercises.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-[14px] text-text-secondary">
            {isVietnamese ? 'Không tìm thấy bài tập phù hợp.' : 'No matching exercises found.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleExercises.map(exercise => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              onClick={() => onSelectExercise(exercise)}
              isVietnamese={isVietnamese}
            />
          ))}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        itemsPerPage={ITEMS_PER_PAGE}
        totalItems={filteredExercises.length}
        itemLabel={isVietnamese ? 'bài tập' : 'exercises'}
        ariaLabel={isVietnamese ? 'Phân trang bài viết' : 'Writing exercise pagination'}
        onPageChange={(newPage) => {
          setPage(newPage)
          window.scrollTo({ top: 120, behavior: 'smooth' })
        }}
        className="mt-8"
      />
    </section>
  )
}

interface ExerciseCardProps {
  exercise: WritingExercise
  onClick: () => void
  isVietnamese: boolean
}

function resolveWritingType(type?: string, isVietnamese?: boolean) {
  switch (type) {
    case 'DESCRIBE_PICTURE':
      return {
        badge: isVietnamese ? 'Part 1: Miêu tả ảnh' : 'Part 1: Picture',
        tag: 'PART 1',
        icon: Image,
      }
    case 'WRITE_EMAIL':
      return {
        badge: isVietnamese ? 'Part 2: Phản hồi email' : 'Part 2: Email',
        tag: 'PART 2',
        icon: Mail,
      }
    case 'EXPRESS_OPINION':
      return {
        badge: isVietnamese ? 'Part 3: Viết luận' : 'Part 3: Essay',
        tag: 'PART 3',
        icon: PenTool,
      }
    default:
      return {
        badge: isVietnamese ? 'Luyện Viết' : 'Writing Exercise',
        tag: 'VIẾT LUẬN',
        icon: FileText,
      }
  }
}

function ExerciseCard({ exercise, onClick, isVietnamese }: ExerciseCardProps) {
  useUiLanguage()
  const difficulty = resolvePracticeDifficulty(exercise.difficulty_level, exercise.writing_level, exercise.cefr_level)
  const typeInfo = resolveWritingType(exercise.exercise_type, isVietnamese)
  const TypeIcon = typeInfo.icon
  const mainTitle = isVietnamese && exercise.title_vi ? exercise.title_vi : exercise.title
  const description = (isVietnamese ? (exercise.description_vi || exercise.description) : exercise.description) || (exercise.topic_name ? tUi('Chủ đề: {{v0}}', { v0: exercise.topic_name }) : tUi('Luyện kỹ năng viết bài chuẩn TOEIC Writing.'))
  const cefrLevel = exercise.cefr_level || 'B1'
  const wordTargetText = exercise.min_words && exercise.max_words
    ? tUi('{{v0}}-{{v1}} từ', { v0: exercise.min_words, v1: exercise.max_words })
    : exercise.min_words
      ? tUi('Tối thiểu {{v0}} từ', { v0: exercise.min_words })
      : (isVietnamese ? 'Viết câu / bài luận' : 'Sentence / Essay')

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
          {tUi('BÀI VIẾT')} {cefrLevel}
        </span>
        <span className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-100 sm:text-[11px] whitespace-nowrap">
          {typeInfo.badge}
        </span>
      </div>

      <div className="relative z-10 space-y-1.5 pt-16 pr-16 pl-4 sm:pt-17 sm:pr-20 sm:pl-4.5">
        <h3 className="line-clamp-2 text-sm font-black leading-snug text-text-primary transition-colors duration-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 sm:text-[15px]">
          {mainTitle}
        </h3>
        <p className="line-clamp-2 text-[11px] leading-relaxed text-text-tertiary">
          {description}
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
            <span>{wordTargetText}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <span>{exercise.total_attempts !== undefined ? tUi('{{v0}} bài nộp', { v0: exercise.total_attempts }) : tUi('Chấm AI 4 tiêu chí')}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5 text-indigo-400 font-bold">
            <span>{practiceDifficultyLabel(difficulty, isVietnamese)} · {cefrLevel}</span>
          </div>
        </div>

        <div className="my-auto flex w-7 shrink-0 flex-col items-center justify-between gap-1.5 rounded-full bg-white py-2 shadow-md transition-all duration-300 group-hover:shadow-indigo-500/25 sm:w-7.5 dark:bg-slate-100">
          <TypeIcon size={11} className="text-slate-900" />
          <FileText size={11} className="text-slate-900" />
          <Play size={11} className="fill-indigo-600 text-indigo-600 transition-transform duration-200 group-hover:scale-115" />
        </div>
      </div>


      <div className="absolute right-0 bottom-0 left-[64px] z-30 flex h-7 items-center rounded-tl-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-500 px-3 shadow-xs">
        <div className="flex w-full items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wide text-white">
          <span className="whitespace-nowrap shrink-0">{typeInfo.tag}</span>
          <span className="text-indigo-100/60 shrink-0">|</span>
          <span className="whitespace-nowrap">
            {exercise.topic_name || (isVietnamese ? 'BÀI VIẾT' : 'ESSAY')}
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
