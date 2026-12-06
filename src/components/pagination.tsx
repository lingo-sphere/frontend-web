// Thanh phân trang dùng chung theo chuẩn giao diện thẻ bo tròn hiển thị tổng mục và điều hướng trang.
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/button'
import { cn } from '@/lib/utils'

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  itemsPerPage?: number
  totalItems?: number
  itemLabel?: string
  ariaLabel?: string
  className?: string
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  totalItems,
  itemLabel,
  ariaLabel,
  className,
}: PaginationProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language.toLowerCase().startsWith('vi')

  if (totalPages <= 1) return null

  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages)
  const resolvedItemLabel = itemLabel ?? (isVietnamese ? 'mục' : 'items')

  const summaryText =
    typeof totalItems === 'number'
      ? isVietnamese
        ? `Trang ${safeCurrentPage} / ${totalPages} · Tổng ${totalItems} ${resolvedItemLabel}`
        : `Page ${safeCurrentPage} / ${totalPages} · ${totalItems} ${resolvedItemLabel}`
      : isVietnamese
        ? `Trang ${safeCurrentPage} / ${totalPages}`
        : `Page ${safeCurrentPage} / ${totalPages}`

  const getShowingText = () => {
    if (!itemsPerPage || !totalItems) return null
    const start = (safeCurrentPage - 1) * itemsPerPage + 1
    const end = Math.min(safeCurrentPage * itemsPerPage, totalItems)
    return isVietnamese
      ? `Hiển thị ${start} - ${end} của ${totalItems}`
      : `Showing ${start} - ${end} of ${totalItems}`
  }

  const getPageNumbers = (): Array<number | string> => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1)
    }
    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, '...', totalPages]
    }
    if (safeCurrentPage >= totalPages - 3) {
      return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
    }
    return [1, '...', safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, '...', totalPages]
  }

  const pagesToRender = getPageNumbers()
  const showingText = getShowingText()

  return (
    <nav
      aria-label={ariaLabel ?? (isVietnamese ? 'Phân trang' : 'Pagination')}
      className={cn(
        'flex w-full flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-2xs sm:flex-row',
        className
      )}
    >
      <span className="text-xs font-semibold text-text-secondary tabular-nums">
        {summaryText}
      </span>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {showingText && (
          <span className="mr-2 text-[13px] text-text-secondary tabular-nums">
            {showingText}
          </span>
        )}

        <Button
          variant="outline"
          size="sm"
          disabled={safeCurrentPage <= 1}
          onClick={() => onPageChange(safeCurrentPage - 1)}
          className="min-w-[70px]"
        >
          {isVietnamese ? 'Trước' : 'Previous'}
        </Button>

        <div className="flex items-center gap-1">
          {pagesToRender.map((page, idx) =>
            typeof page === 'string' ? (
              <span
                key={`dots-${idx}`}
                className="flex h-8 w-6 items-center justify-center text-[13px] text-text-tertiary"
              >
                ...
              </span>
            ) : (
              <button
                key={page}
                type="button"
                aria-current={safeCurrentPage === page ? 'page' : undefined}
                onClick={() => onPageChange(page)}
                className={cn(
                  'flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-full px-2 text-[13px] font-medium tabular-nums transition-colors',
                  safeCurrentPage === page
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-secondary hover:bg-surface-hover'
                )}
              >
                {page}
              </button>
            )
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={safeCurrentPage >= totalPages}
          onClick={() => onPageChange(safeCurrentPage + 1)}
          className="min-w-[70px]"
        >
          {isVietnamese ? 'Sau' : 'Next'}
        </Button>
      </div>
    </nav>
  )
}
