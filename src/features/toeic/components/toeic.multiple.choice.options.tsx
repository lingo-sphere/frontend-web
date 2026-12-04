// Component hiển thị danh sách các lựa chọn đáp án trắc nghiệm cho câu hỏi TOEIC.
import { CheckCircle2, XCircle } from 'lucide-react'

interface ToeicMultipleChoiceOptionsProps {
  options?: Array<{ key: string; textEn: string }>
  selectedOption?: string
  correctOption?: string
  showAnswer: boolean
  isSubmitted: boolean
  hideOptionText?: boolean
  onSelectAnswer: (key: string) => void
}

export function ToeicMultipleChoiceOptions({
  options,
  selectedOption,
  correctOption,
  showAnswer,
  isSubmitted,
  hideOptionText = false,
  onSelectAnswer,
}: ToeicMultipleChoiceOptionsProps) {
  const shouldHideText = hideOptionText && !showAnswer && !isSubmitted

  if (shouldHideText) {
    const optionCount = options?.length || 4
    const gridClass = optionCount === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'

    return (
      <div className={`mt-4 grid gap-3 ${gridClass}`}>
        {options?.map((option) => {
          const isSelected = selectedOption === option.key
          return (
            <button
              key={option.key}
              type="button"
              onClick={() => onSelectAnswer(option.key)}
              disabled={isSubmitted}
              aria-label={`Option ${option.key}`}
              className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center font-semibold transition-colors cursor-pointer ${
                isSelected
                  ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                  : 'border-border bg-surface text-text-primary hover:border-primary/50 hover:bg-primary/5'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${
                  isSelected ? 'bg-primary text-white' : 'bg-surface-subtle text-text-primary'
                }`}
              >
                {option.key}
              </span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="mt-4 space-y-2">
      {options?.map((option) => {
        const isSelected = selectedOption === option.key
        const isCorrect = showAnswer && option.key === correctOption
        const isWrong = showAnswer && isSelected && option.key !== correctOption

        return (
          <button
            key={option.key}
            onClick={() => onSelectAnswer(option.key)}
            disabled={isSubmitted}
            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
              isCorrect
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 dark:border-indigo-500'
                : isWrong
                  ? 'border-red-500 bg-red-50 dark:bg-rose-950/40 dark:border-rose-500'
                  : isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-medium ${
                isCorrect
                  ? 'bg-indigo-500 text-white'
                  : isWrong
                    ? 'bg-red-500 text-white'
                    : isSelected
                      ? 'bg-primary text-white'
                      : 'bg-surface-subtle'
              }`}
            >
              {option.key}
            </span>
            <span
              className={`flex-1 text-[14px] ${
                isCorrect
                  ? 'font-medium text-indigo-700 dark:text-indigo-300'
                  : isWrong
                    ? 'text-red-700 dark:text-rose-300'
                    : 'text-text-primary'
              }`}
            >
              {option.textEn}
              {isCorrect && <CheckCircle2 size={14} className="ml-2 inline text-indigo-600 dark:text-indigo-400" />}
              {isWrong && <XCircle size={14} className="ml-2 inline text-red-600 dark:text-rose-400" />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
