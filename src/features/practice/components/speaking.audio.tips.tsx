'use client'

import { useState } from 'react'
import { ChevronDown, Mic, Volume2 } from 'lucide-react'

interface SpeakingAudioTipsCardProps {
  isVietnamese: boolean
  compact?: boolean
  className?: string
}

export function SpeakingAudioTipsCard({
  isVietnamese,
  compact = false,
  className = '',
}: SpeakingAudioTipsCardProps) {
  const [open, setOpen] = useState(!compact)

  const tips = isVietnamese
    ? [
        {
          title: 'Không gian yên tĩnh',
          detail: 'Hạn chế tiếng ồn xung quanh, tránh quạt thổi thẳng vào micro để không bị rè hoặc lẫn tạp âm.',
        },
        {
          title: 'Khoảng cách micro 15–20 cm',
          detail: 'Không dí sát miệng vào micro (dễ vỡ tiếng, bật hơi p/b/t) và không để quá xa khiến âm bị yếu.',
        },
        {
          title: 'Nói to, rõ âm cuối',
          detail: 'Phát âm tròn chữ, nhấn rõ các âm cuối (-s, -ed, -t, -d) với tốc độ vừa phải, ngắt nghỉ tự nhiên.',
        },
        {
          title: 'Nghe lại trước khi nộp',
          detail: 'Kiểm tra nhanh bản thu xem có bị rè, mất tiếng hay cắt đầu/đuôi; có thể thu lại nếu chưa rõ.',
        },
      ]
    : [
        {
          title: 'Quiet environment',
          detail: 'Minimize background noise and keep fans or airflow away from the microphone to prevent static.',
        },
        {
          title: 'Keep 15–20 cm distance',
          detail: 'Avoid speaking right against the mic (causes clipping/pops) or too far away (weak signal).',
        },
        {
          title: 'Speak clearly & enunciate endings',
          detail: 'Maintain steady volume and pace, articulating word endings (-s, -ed, -t, -d) and natural pauses.',
        },
        {
          title: 'Review before submitting',
          detail: 'Play back your recording to verify there is no clipping, silence, or cut-off words; retake if needed.',
        },
      ]

  if (compact) {
    return (
      <div
        className={`rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs dark:border-amber-800/60 dark:bg-amber-950/20 ${className}`}
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-2 text-left font-semibold text-amber-900 dark:text-amber-200 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Mic size={14} className="shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>
              {isVietnamese
                ? 'Lưu ý thu âm để AI chấm chính xác (giảm rè & nhiễu nền)'
                : 'Recording tips for accurate AI grading (avoid noise & clipping)'}
            </span>
          </span>
          <ChevronDown
            size={15}
            aria-hidden="true"
            className={`shrink-0 text-amber-700 transition-transform dark:text-amber-300 ${open ? 'rotate-180' : ''}`}
          />
        </button>

        {open && (
          <ul className="mt-2.5 grid gap-2 border-t border-amber-200/70 pt-2.5 sm:grid-cols-2 dark:border-amber-800/50">
            {tips.map((tip) => (
              <li key={tip.title} className="leading-relaxed text-amber-950/90 dark:text-amber-100/90">
                <strong className="font-semibold">{tip.title}:</strong> {tip.detail}
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div
      className={`rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 dark:border-amber-800/60 dark:bg-amber-950/20 ${className}`}
    >
      <div className="flex items-center gap-2 text-[13px] font-bold text-amber-900 dark:text-amber-200">
        <Volume2 size={16} className="shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <span>
          {isVietnamese
            ? 'Lưu ý chất lượng âm thanh trước khi bắt đầu'
            : 'Audio Quality Checklist Before Starting'}
        </span>
      </div>
      <ul className="mt-2.5 grid gap-2.5 text-[12px] sm:grid-cols-2">
        {tips.map((tip) => (
          <li
            key={tip.title}
            className="rounded-lg border border-amber-200/60 bg-white/70 px-3 py-2 leading-relaxed text-amber-950/90 dark:border-amber-800/40 dark:bg-slate-900/40 dark:text-amber-100/90"
          >
            <span className="block font-semibold text-amber-900 dark:text-amber-200">{tip.title}</span>
            <span className="text-text-secondary">{tip.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
