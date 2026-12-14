// Component bộ lọc danh mục có thanh chọn trượt mượt và ô tìm kiếm cho lịch sử bài kiểm tra.
'use client'

import { Search } from 'lucide-react'
import { ExamHistoryTab } from '@/features/toeic/hooks/use.exam.history'
import { TabIndicator } from '@/components/motion/tab.transition'
import { useLanguage } from '@/hooks/use.language'

interface ExamHistoryFiltersProps {
  activeTab: ExamHistoryTab
  onSelectTab: (tab: ExamHistoryTab) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  counts: {
    all: number
    placement: number
    chapterTest: number
    finalTest: number
  }
}

export function ExamHistoryFilters({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  counts,
}: ExamHistoryFiltersProps) {
  const { isVietnamese: isVi } = useLanguage()

  const filterTabs: Array<{
    id: ExamHistoryTab
    label: string
    idleClass: string
    indicatorClass: string
  }> = [
    {
      id: 'ALL',
      label: isVi ? `Tất cả (${counts.all})` : `All (${counts.all})`,
      idleClass: 'bg-surface-subtle text-text-secondary hover:text-text-primary',
      indicatorClass: 'bg-primary shadow-xs',
    },
    {
      id: 'PLACEMENT',
      label: isVi ? `Test đầu vào (${counts.placement})` : `Placement (${counts.placement})`,
      idleClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20',
      indicatorClass: 'bg-sky-600 shadow-xs',
    },
    {
      id: 'CHAPTER_TEST',
      label: isVi ? `Kiểm tra chương (${counts.chapterTest})` : `Chapter Tests (${counts.chapterTest})`,
      idleClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-500/20',
      indicatorClass: 'bg-indigo-600 shadow-xs',
    },
    {
      id: 'FINAL_TEST',
      label: isVi ? `Tốt nghiệp (${counts.finalTest})` : `Final Exams (${counts.finalTest})`,
      idleClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 hover:bg-purple-500/20',
      indicatorClass: 'bg-purple-600 shadow-xs',
    },
  ]

  return (
    <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center">
      <div
        role="tablist"
        aria-label={isVi ? 'Lọc loại bài kiểm tra' : 'Filter test types'}
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none"
      >
        {filterTabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab.id)}
              className={`relative whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                isActive ? 'text-white' : tab.idleClass
              }`}
            >
              {isActive && (
                <TabIndicator
                  layoutId="exam-history-filter-tab"
                  className={tab.indicatorClass}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          )
        })}
      </div>

      <div className="relative w-full shrink-0 md:w-64">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={isVi ? 'Tìm kiếm bài thi...' : 'Search exams...'}
          className="w-full rounded-xl border border-border bg-surface py-1.5 pl-9 pr-3.5 text-xs text-text-primary placeholder:text-text-tertiary transition-colors focus:border-primary focus:outline-none"
        />
      </div>
    </div>
  )
}
