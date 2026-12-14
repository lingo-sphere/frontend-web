'use client'

import type { ToeicEstimate } from '@/types/toeic.estimate'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function ToeicEstimateCard({ estimate }: { estimate?: ToeicEstimate | null }) {
  useUiLanguage()
  if (!estimate) return null
  const skills = [
    ['Listening', estimate.listening_scaled_score, 495],
    ['Reading', estimate.reading_scaled_score, 495],
    ['Speaking', estimate.speaking_scaled_score, 200],
    ['Writing', estimate.writing_scaled_score, 200],
  ] as const
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-bold text-text-primary">{tUi('Điểm TOEIC ước tính')}</h2>
      <div className="flex flex-wrap gap-3 text-sm font-semibold text-primary">
        {estimate.total_scaled_score != null && <span>L&amp;R {estimate.total_scaled_score}/990</span>}
        {estimate.sw_total_scaled_score != null && <span>S&amp;W {estimate.sw_total_scaled_score}/400</span>}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-text-secondary">
        {skills.map(([skill, score, max]) => score != null && <span key={skill}>{skill}: {score}/{max}</span>)}
      </div>
      <p className="text-xs text-text-tertiary">{tUi('Ước tính tham khảo, không phải điểm thi chính thức.')}</p>
    </section>
  )
}
