'use client'

import { useState, useEffect } from 'react'
import {
  Volume2,
  Award,
  Target,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Headphones,
  Zap,
  History,
} from 'lucide-react'
import { Card } from '@/components/card'
import { Button } from '@/components/button'
import { useLanguage } from '@/hooks/use.language'
import {
  pronunciationService,
  type PhonemeMasteryResponse,
  type PhonemeSkillItem,
  type PronunciationAnalyticsResponse,
} from '@/features/practice/services/pronunciation.service'
import {
  buildIpaPracticeUrl,
  classifyPhonemeTier,
  getEffectiveChronicPhonemes,
  getPronunciationExerciseTypeLabel,
  resolvePhonemeStatus,
} from '@/features/practice/lib/pronunciation.helpers'

const ALL_44_PHONEMES = [
  // Monophthongs (12)
  { symbol: 'iː', type: 'VOWEL' },
  { symbol: 'ɪ', type: 'VOWEL' },
  { symbol: 'ʊ', type: 'VOWEL' },
  { symbol: 'uː', type: 'VOWEL' },
  { symbol: 'e', type: 'VOWEL' },
  { symbol: 'ə', type: 'VOWEL' },
  { symbol: 'ɜː', type: 'VOWEL' },
  { symbol: 'ɔː', type: 'VOWEL' },
  { symbol: 'æ', type: 'VOWEL' },
  { symbol: 'ʌ', type: 'VOWEL' },
  { symbol: 'ɑː', type: 'VOWEL' },
  { symbol: 'ɒ', type: 'VOWEL' },
  // Diphthongs (8)
  { symbol: 'ɪə', type: 'DIPHTHONG' },
  { symbol: 'eɪ', type: 'DIPHTHONG' },
  { symbol: 'ʊə', type: 'DIPHTHONG' },
  { symbol: 'ɔɪ', type: 'DIPHTHONG' },
  { symbol: 'əʊ', type: 'DIPHTHONG' },
  { symbol: 'eə', type: 'DIPHTHONG' },
  { symbol: 'aɪ', type: 'DIPHTHONG' },
  { symbol: 'aʊ', type: 'DIPHTHONG' },
  // Consonants (24)
  { symbol: 'p', type: 'CONSONANT' },
  { symbol: 'b', type: 'CONSONANT' },
  { symbol: 't', type: 'CONSONANT' },
  { symbol: 'd', type: 'CONSONANT' },
  { symbol: 'tʃ', type: 'CONSONANT' },
  { symbol: 'dʒ', type: 'CONSONANT' },
  { symbol: 'k', type: 'CONSONANT' },
  { symbol: 'g', type: 'CONSONANT' },
  { symbol: 'f', type: 'CONSONANT' },
  { symbol: 'v', type: 'CONSONANT' },
  { symbol: 'θ', type: 'CONSONANT' },
  { symbol: 'ð', type: 'CONSONANT' },
  { symbol: 's', type: 'CONSONANT' },
  { symbol: 'z', type: 'CONSONANT' },
  { symbol: 'ʃ', type: 'CONSONANT' },
  { symbol: 'ʒ', type: 'CONSONANT' },
  { symbol: 'm', type: 'CONSONANT' },
  { symbol: 'n', type: 'CONSONANT' },
  { symbol: 'ŋ', type: 'CONSONANT' },
  { symbol: 'h', type: 'CONSONANT' },
  { symbol: 'l', type: 'CONSONANT' },
  { symbol: 'r', type: 'CONSONANT' },
  { symbol: 'w', type: 'CONSONANT' },
  { symbol: 'j', type: 'CONSONANT' },
]

interface PronunciationDetailTabProps {
  userId?: string
  period?: 'today' | '7d' | '30d' | '90d' | 'all'
  onNavigate: (path: string) => void
}

type PhonemeEvidenceWithBreakdown = NonNullable<PhonemeSkillItem['evidence_stats']> & {
  perception_attempts?: number
  recognition_attempts?: number
}

function getPhonemeAttemptCount(item?: PhonemeSkillItem | null): number {
  if (!item) return 0
  const evidenceTotal = item.evidence_stats?.total_attempts
  if (typeof evidenceTotal === 'number') return evidenceTotal
  const topLevelTotal = (item as PhonemeSkillItem & { total_attempts?: number }).total_attempts
  if (typeof topLevelTotal === 'number') return topLevelTotal
  return item.recent_events?.length ?? 0
}

export function PronunciationDetailTab({ userId, onNavigate, period = 'all' }: PronunciationDetailTabProps) {
  const { isVietnamese: isVi } = useLanguage()
  const [loadingMastery, setLoadingMastery] = useState(true)
  const [loadingAnalytics, setLoadingAnalytics] = useState(true)
  const [masteryError, setMasteryError] = useState(false)
  const [analyticsError, setAnalyticsError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [data, setData] = useState<PhonemeMasteryResponse | null>(null)
  const [analytics, setAnalytics] = useState<PronunciationAnalyticsResponse | null>(null)

  // All-time phoneme mastery matrix — only re-fetch when userId changes or user retries
  useEffect(() => {
    if (!userId) {
      setLoadingMastery(false)
      return
    }

    let active = true
    setLoadingMastery(true)
    setMasteryError(false)
    pronunciationService
      .getPhonemeMastery(userId)
      .then((masteryRes) => {
        if (!active) return
        setData(masteryRes)
        setMasteryError(false)
      })
      .catch(() => {
        if (!active) return
        setMasteryError(true)
      })
      .finally(() => {
        if (active) setLoadingMastery(false)
      })
    return () => {
      active = false
    }
  }, [userId, retryCount])

  // Period-scoped analytics — re-fetch when userId, period, or retry changes
  useEffect(() => {
    if (!userId) {
      setLoadingAnalytics(false)
      return
    }

    let active = true
    setLoadingAnalytics(true)
    setAnalyticsError(false)
    pronunciationService
      .getPhonemeAnalytics(userId, period)
      .then((analyticsRes) => {
        if (!active) return
        setAnalytics(analyticsRes)
        setAnalyticsError(false)
      })
      .catch(() => {
        if (!active) return
        setAnalyticsError(true)
      })
      .finally(() => {
        if (active) setLoadingAnalytics(false)
      })
    return () => {
      active = false
    }
  }, [userId, period, retryCount])

  const initialLoading =
    (loadingMastery && !data && !masteryError) ||
    (loadingAnalytics && !analytics && !analyticsError && !data)

  if (initialLoading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs text-text-tertiary">
          {isVi ? 'Đang tổng hợp dữ liệu Ngữ âm IPA...' : 'Loading IPA pronunciation analytics...'}
        </p>
      </div>
    )
  }

  if (masteryError && analyticsError && !data && !analytics) {
    return (
      <Card
        role="alert"
        className="flex flex-col items-center justify-center gap-3 border-rose-500/30 bg-surface p-8 text-center"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
          <AlertTriangle size={22} />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-text-primary">
            {isVi ? 'Không thể tải dữ liệu Ngữ âm IPA' : 'Could not load IPA pronunciation data'}
          </h4>
          <p className="max-w-md text-xs text-text-secondary">
            {isVi
              ? 'Đã xảy ra lỗi khi tải ma trận âm vị và thống kê luyện tập. Vui lòng thử lại.'
              : 'An error occurred while fetching your phoneme mastery matrix and practice analytics. Please retry.'}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setRetryCount((c) => c + 1)}
          className="gap-1.5"
        >
          <RotateCcw size={14} />
          <span>{isVi ? 'Thử lại' : 'Retry'}</span>
        </Button>
      </Card>
    )
  }

  const skillsMap = data?.phoneme_skills || {}
  const skillsList = Object.values(skillsMap)

  // Compute breakdown metrics across practiced phonemes only (no zero-padding unpracticed sub-skills)
  let masteredCount = 0
  let strongCount = 0
  let developingCount = 0
  let weakCount = 0
  let perceptionSum = 0
  let perceptionCount = 0
  let recognitionSum = 0
  let recognitionCount = 0

  for (const item of skillsList) {
    const totalAttempts = getPhonemeAttemptCount(item)
    const status = resolvePhonemeStatus(item)
    const isPracticed =
      status !== 'NOT_STARTED' || totalAttempts > 0 || (item.mastery_score ?? 0) > 0
    if (!isPracticed) continue

    const tier = classifyPhonemeTier(item)
    if (tier === 'MASTERED') masteredCount++
    else if (tier === 'STRONG') strongCount++
    else if (tier === 'DEVELOPING') developingCount++
    else weakCount++

    const evidence = item.evidence_stats as PhonemeEvidenceWithBreakdown | undefined
    const perceptionAttempts =
      evidence?.perception_attempts ??
      (item.recent_events?.filter(
        (e) => e.source === 'IPA_LISTEN' || e.source === 'IPA_MINIMAL_PAIR',
      ).length ?? 0)
    const hasPerception =
      (typeof item.perception_score === 'number' && item.perception_score > 0) ||
      perceptionAttempts > 0
    if (hasPerception) {
      perceptionSum += item.perception_score ?? 0
      perceptionCount++
    }

    const recognitionAttempts =
      evidence?.recognition_attempts ??
      (item.recent_events?.filter((e) => e.source === 'IPA_RECOGNIZE').length ?? 0)
    const hasRecognition =
      (typeof item.recognition_score === 'number' && item.recognition_score > 0) ||
      recognitionAttempts > 0
    if (hasRecognition) {
      recognitionSum += item.recognition_score ?? 0
      recognitionCount++
    }
  }

  const practicedCount = masteredCount + strongCount + developingCount + weakCount
  const unpracticedCount = Math.max(0, 44 - practicedCount)
  const avgPerception = perceptionCount > 0 ? Math.round(perceptionSum / perceptionCount) : null
  const avgRecognition = recognitionCount > 0 ? Math.round(recognitionSum / recognitionCount) : null
  const masteredPercent = Math.round(((masteredCount + strongCount) / 44) * 100)

  // Effective chronic confusion pairs (period-aware: never leaks all-time errors into shorter periods)
  const chronicErrors = getEffectiveChronicPhonemes(analytics, data, period)
  const isUpdatingAnalytics = loadingAnalytics && Boolean(data)

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {(masteryError || analyticsError) && (
        <div
          role="alert"
          className="flex flex-col gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-400 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span>
              {masteryError
                ? isVi
                  ? 'Không thể tải ma trận 44 âm vị. Dữ liệu làm chủ âm hiện chưa đầy đủ.'
                  : 'Could not load the 44-phoneme mastery matrix. Mastery data may be incomplete.'
                : isVi
                ? 'Không thể tải thống kê hành vi và lịch sử ngữ âm cho khoảng thời gian đã chọn.'
                : 'Could not load pronunciation behavior stats and history for the selected period.'}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRetryCount((c) => c + 1)}
            className="h-7 shrink-0 gap-1.5 self-start text-xs sm:self-auto"
          >
            <RotateCcw size={12} />
            <span>{isVi ? 'Thử lại' : 'Retry'}</span>
          </Button>
        </div>
      )}

      {/* Header Banner */}
      <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-500/10 via-surface to-surface p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <Volume2 size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-text-primary">
                {isVi
                  ? 'Năng lực Ngữ âm & Bảng phiên âm quốc tế (IPA)'
                  : 'Pronunciation Proficiency & IPA Chart'}
              </h3>
              <p className="mt-1 text-xs text-text-secondary max-w-xl">
                {isVi
                  ? 'Theo dõi mức độ làm chủ 44 âm chuẩn quốc tế qua mô hình tích lũy bằng chứng đa chiều: Nghe phân biệt âm (Perception), Nhận diện ký tự (Recognition) và Vị trí ngữ âm trong từ.'
                  : 'Track mastery across all 44 International Phonetic Alphabet sounds using multi-dimensional evidence: sound perception, symbol recognition, and phoneme position in words.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              className="gap-2 bg-primary text-white hover:bg-primary-hover shadow-xs"
              onClick={() => onNavigate('/ipa')}
            >
              <BookOpen size={16} />
              <span>{isVi ? 'Bảng tra cứu 44 âm' : 'Explore 44 IPA Sounds'}</span>
              <ArrowRight size={14} />
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Metrics Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card className="p-4 bg-surface border-border">
          <div className="flex items-center gap-2 text-xs font-semibold text-text-tertiary">
            <Award size={15} className="text-amber-500" />
            <span>{isVi ? 'Đã làm chủ vững' : 'Proficient Sounds'}</span>
          </div>
          <p className="mt-2 text-2xl font-black text-text-primary tabular-nums">
            {masteryError && !data ? '--' : masteredCount + strongCount}{' '}
            <span className="text-sm font-normal text-text-tertiary">
              / 44 {isVi ? 'âm' : 'sounds'}
            </span>
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
            <span>
              {masteryError && !data
                ? '--'
                : `${masteredPercent}% ${isVi ? 'bảng âm' : 'of chart'}`}
            </span>
            <span className="text-text-tertiary font-normal">
              ({masteredCount} Mastered)
            </span>
          </div>
        </Card>

        <Card className="p-4 bg-surface border-border">
          <div className="flex items-center gap-2 text-xs font-semibold text-text-tertiary">
            <Target size={15} className="text-blue-500" />
            <span>{isVi ? 'Nghe phân biệt (Perception)' : 'Sound Perception'}</span>
          </div>
          <p className="mt-2 text-2xl font-black text-text-primary tabular-nums">
            {avgPerception !== null ? `${avgPerception}%` : '--'}
          </p>
          <p className="mt-2 text-[11px] text-text-tertiary">
            {isVi
              ? 'Khả năng nhận biết âm qua Minimal Pair'
              : 'Distinguishing sounds via minimal pairs'}
          </p>
        </Card>

        <Card className="p-4 bg-surface border-border">
          <div className="flex items-center gap-2 text-xs font-semibold text-text-tertiary">
            <Sparkles size={15} className="text-purple-500" />
            <span>{isVi ? 'Nhận diện mặt chữ (Recognition)' : 'Symbol Recognition'}</span>
          </div>
          <p className="mt-2 text-2xl font-black text-text-primary tabular-nums">
            {avgRecognition !== null ? `${avgRecognition}%` : '--'}
          </p>
          <p className="mt-2 text-[11px] text-text-tertiary">
            {isVi
              ? 'Liên kết chữ viết với ký hiệu ngữ âm'
              : 'Linking spelling with phonetic symbols'}
          </p>
        </Card>

        <Card className="p-4 bg-surface border-border">
          <div className="flex items-center gap-2 text-xs font-semibold text-text-tertiary">
            <TrendingUp size={15} className="text-indigo-500" />
            <span>{isVi ? 'Lượt luyện trong khoảng đã chọn' : 'Attempts in Period'}</span>
          </div>
          <p className="mt-2 text-2xl font-black text-text-primary tabular-nums">
            {analyticsError && !analytics ? '--' : (analytics?.behavior_stats?.total_attempts ?? 0)}{' '}
            <span className="text-sm font-normal text-text-tertiary">
              {isVi ? 'lượt' : 'attempts'}
            </span>
          </p>
          <p className="mt-2 text-[11px] text-text-tertiary">
            {isVi
              ? 'Các lượt luyện ngữ âm đã hoàn thành'
              : 'Completed pronunciation drills'}
          </p>
        </Card>
      </div>

      {/* 44 Phonemes Distribution Bar */}
      <Card className="p-5 bg-surface border-border">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="text-sm font-bold text-text-primary">
              {isVi ? 'Phân bổ năng lực 44 âm vị quốc tế' : '44 IPA Phoneme Proficiency Distribution'}
            </h4>
            <p className="text-xs text-text-tertiary">
              {isVi
                ? 'Tiến độ làm chủ bảng âm dựa trên đường cong bão hòa Diminishing Returns'
                : 'Chart mastery progress based on the diminishing-returns evidence model'}
            </p>
          </div>
          <span className="text-xs font-bold text-primary">
            {practicedCount} / 44 {isVi ? 'âm đã chạm tới' : 'sounds practiced'}
          </span>
        </div>

        {/* Stacked Progress Bar */}
        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-surface-subtle border border-border/80">
          <div
            title={isVi ? `Mastered: ${masteredCount} âm` : `Mastered: ${masteredCount} sounds`}
            className="bg-indigo-500 transition-all duration-300"
            style={{ width: `${(masteredCount / 44) * 100}%` }}
          />
          <div
            title={isVi ? `Strong: ${strongCount} âm` : `Strong: ${strongCount} sounds`}
            className="bg-blue-500 transition-all duration-300"
            style={{ width: `${(strongCount / 44) * 100}%` }}
          />
          <div
            title={isVi ? `Developing: ${developingCount} âm` : `Developing: ${developingCount} sounds`}
            className="bg-amber-500 transition-all duration-300"
            style={{ width: `${(developingCount / 44) * 100}%` }}
          />
          <div
            title={isVi ? `Cần khắc phục: ${weakCount} âm` : `Needs review: ${weakCount} sounds`}
            className="bg-orange-500 transition-all duration-300"
            style={{ width: `${(weakCount / 44) * 100}%` }}
          />
          <div
            title={isVi ? `Chưa luyện: ${unpracticedCount} âm` : `Unpracticed: ${unpracticedCount} sounds`}
            className="bg-surface-subtle transition-all duration-300"
            style={{ width: `${(unpracticedCount / 44) * 100}%` }}
          />
        </div>

        {/* Legend */}
        <div className="mt-3.5 flex flex-wrap items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            <span className="text-text-secondary">Mastered ({masteredCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
            <span className="text-text-secondary">Strong ({strongCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <span className="text-text-secondary">Developing ({developingCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
            <span className="text-text-secondary">
              {isVi ? 'Cần ôn' : 'Needs Review'} ({weakCount})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="text-text-tertiary">
              {isVi ? 'Chưa luyện' : 'Not Started'} ({unpracticedCount})
            </span>
          </div>
        </div>
      </Card>

      {/* Mini 44 IPA Matrix */}
      <Card className="p-5 bg-surface border-border">
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-sm font-bold text-text-primary">
            {isVi ? 'Lưới tổng quan 44 âm IPA' : '44 IPA Sounds Matrix'}
          </h4>
          <span className="text-[11px] text-text-tertiary">
            {isVi
              ? 'Bấm vào âm bất kỳ để chuyển đến trang luyện âm'
              : 'Click any phoneme to jump directly to focused practice'}
          </span>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-11 gap-2">
          {ALL_44_PHONEMES.map((item) => {
            const cleanSym = item.symbol.replace(/^\/+|\/+$/g, '')
            const skill =
              skillsMap[`/${cleanSym}/`] ||
              skillsMap[cleanSym] ||
              skillsMap[item.symbol]

            const score = skill?.mastery_score || 0
            const totalAttempts = getPhonemeAttemptCount(skill)
            const status = resolvePhonemeStatus(skill)
            const rawTier = classifyPhonemeTier(skill)
            const isPracticed =
              rawTier !== 'NOT_STARTED' || totalAttempts > 0 || score > 0
            const tier = isPracticed && rawTier === 'NOT_STARTED' ? 'WEAK' : rawTier

            let bgClass = 'border-border/60 bg-surface-subtle/50 text-text-tertiary hover:border-primary/50'
            if (tier === 'MASTERED') {
              bgClass = 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold'
            } else if (tier === 'STRONG') {
              bgClass = 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold'
            } else if (tier === 'DEVELOPING') {
              bgClass = 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold'
            } else if (tier === 'WEAK') {
              bgClass = 'border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400'
            }

            return (
              <button
                key={item.symbol}
                type="button"
                onClick={() => onNavigate(buildIpaPracticeUrl(cleanSym))}
                className={`flex flex-col items-center justify-center rounded-xl border p-2 text-center transition hover:scale-105 cursor-pointer ${bgClass}`}
                title={`/${item.symbol}/: ${
                  isPracticed
                    ? `${score}% (${status})`
                    : isVi
                    ? 'Chưa luyện'
                    : 'Not started'
                }`}
              >
                <span className="font-mono text-sm font-bold">/{item.symbol}/</span>
                <span className="mt-0.5 text-[9px] font-semibold opacity-90">
                  {isPracticed ? `${score}%` : '—'}
                </span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* Period-scoped analytics container */}
      <div
        className={`space-y-6 transition-opacity duration-150 ${
          isUpdatingAnalytics ? 'opacity-60' : ''
        }`}
      >
        {/* Section 1: Chẩn đoán Điểm yếu Ngữ âm & Cặp âm hay nhầm lẫn */}
        <Card className="p-5 sm:p-6 bg-surface border-border shadow-xs">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-text-primary">
                  {isVi
                    ? 'Chẩn đoán Điểm yếu Ngữ âm & Cặp âm hay nhầm lẫn'
                    : 'Phoneme Weaknesses & Frequent Confusion Pairs'}
                </h4>
                <p className="text-xs text-text-tertiary">
                  {isVi
                    ? 'Phân tích các âm vị bạn có tỷ lệ nhận diện sai cao nhất hoặc thường xuyên nghe nhầm'
                    : 'Phonemes with the highest misidentification rate or recurring listening confusions'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isUpdatingAnalytics && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              )}
              <span className="text-xs font-semibold text-text-tertiary">
                {chronicErrors.length > 0
                  ? isVi
                    ? `${chronicErrors.length} cặp âm cần chú ý`
                    : `${chronicErrors.length} pairs to review`
                  : isVi
                  ? 'Chưa phát hiện điểm yếu'
                  : 'No recurring confusions'}
              </span>
            </div>
          </div>

          {chronicErrors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {chronicErrors.map((err, idx) => {
                const cleanExp = err.expected.replace(/^\/+|\/+$/g, '')
                const cleanAct = err.actual.replace(/^\/+|\/+$/g, '')

                return (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/80 bg-surface-subtle p-3.5 transition hover:border-primary/40 hover:bg-surface-hover/50"
                  >
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <div className="flex items-center gap-1.5 font-mono text-sm">
                        <span className="rounded-lg bg-indigo-500/10 px-2 py-1 font-bold text-indigo-600 dark:text-indigo-400">
                          /{cleanExp}/
                        </span>
                        <span className="text-xs text-text-tertiary font-sans font-medium">
                          {isVi ? 'hay nhầm sang' : 'confused with'}
                        </span>
                        <span className="rounded-lg bg-rose-500/10 px-2 py-1 font-bold text-rose-600 dark:text-rose-400">
                          /{cleanAct}/
                        </span>
                      </div>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold text-rose-500 border border-rose-500/20">
                        {err.frequency} {isVi ? 'lần' : 'x'}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      className="h-8 gap-1.5 text-xs bg-primary text-white hover:bg-primary-hover shadow-xs cursor-pointer self-start sm:self-auto"
                      onClick={() => onNavigate(buildIpaPracticeUrl(cleanExp))}
                    >
                      <RotateCcw size={12} />
                      <span>
                        {isVi ? `Luyện lại /${cleanExp}/ ngay` : `Practice /${cleanExp}/`}
                      </span>
                    </Button>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
              <CheckCircle2 size={28} className="text-indigo-500 mb-2" />
              <p className="text-xs font-semibold text-text-primary">
                {isVi
                  ? 'Năng lực phân biệt âm rất tốt!'
                  : 'Strong phoneme discrimination!'}
              </p>
              <p className="mt-1 text-[11px] text-text-tertiary max-w-sm">
                {isVi
                  ? 'Bạn chưa ghi nhận lỗi lặp lại cố hữu nào giữa các cặp âm đối lập trong khoảng thời gian này.'
                  : 'No recurring minimal-pair confusion errors recorded in the selected period.'}
              </p>
            </div>
          )}
        </Card>

        {/* Section 2: Hành vi & Tốc độ Thực hành */}
        <Card className="p-5 sm:p-6 bg-surface border-border shadow-xs">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <Headphones size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-text-primary">
                {isVi
                  ? 'Hành Vi & Tốc Độ Thực Hành Ngữ Âm'
                  : 'Pronunciation Practice Behavior & Reflex Speed'}
              </h4>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? 'Đánh giá thói quen nghe lại âm thanh, tốc độ phản xạ và độ tự tin khi nhận diện'
                  : 'Measures audio replay habits, response speed, and first-listen accuracy'}
              </p>
            </div>
          </div>

          {/* 3 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-5">
            <div className="rounded-xl border border-border bg-surface-subtle p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-text-tertiary">
                <span>{isVi ? 'Số lần nghe lại TB' : 'Avg Replays'}</span>
                <Volume2 size={15} className="text-blue-500" />
              </div>
              <p className="mt-2 text-2xl font-black text-text-primary tabular-nums">
                {(analytics?.behavior_stats?.total_attempts ?? 0) > 0
                  ? analytics?.behavior_stats?.avg_replays_per_question
                  : '--'}{' '}
                <span className="text-xs font-normal text-text-tertiary">
                  {isVi ? 'lần / câu' : 'per item'}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-text-tertiary">
                {!(analytics?.behavior_stats?.total_attempts)
                  ? isVi
                    ? 'Chưa có lượt luyện trong khoảng này'
                    : 'No attempts recorded in this period'
                  : (analytics?.behavior_stats?.avg_replays_per_question ?? 0) <= 1.3
                  ? isVi
                    ? '⚡ Phản xạ nghe tức thì, độ tự tin cao'
                    : '⚡ Instant listening reflex, high confidence'
                  : (analytics?.behavior_stats?.avg_replays_per_question ?? 1) <= 2.2
                  ? isVi
                    ? '👍 Nghe kiểm tra cẩn thận trước khi chọn'
                    : '👍 Careful double-check before answering'
                  : isVi
                  ? '🔍 Cần nghe nhiều lần để nhận diện'
                  : '🔍 Needs multiple replays to recognize sounds'}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface-subtle p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-text-tertiary">
                <span>{isVi ? 'Tốc độ phản xạ TB' : 'Avg Response Time'}</span>
                <Zap size={15} className="text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-black text-text-primary tabular-nums">
                {(analytics?.behavior_stats?.total_attempts ?? 0) > 0
                  ? analytics?.behavior_stats?.avg_time_spent_seconds
                  : '--'}{' '}
                <span className="text-xs font-normal text-text-tertiary">
                  {isVi ? 'giây / câu' : 'sec / item'}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-text-tertiary">
                {isVi
                  ? 'Thời gian xử lý tín hiệu âm thanh và chọn đáp án'
                  : 'Time spent processing audio and selecting an answer'}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface-subtle p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-text-tertiary">
                <span>{isVi ? 'Chuẩn xác lần nghe đầu' : 'First-Listen Accuracy'}</span>
                <Award size={15} className="text-indigo-500" />
              </div>
              <p className="mt-2 text-2xl font-black text-text-primary tabular-nums">
                {(analytics?.behavior_stats?.total_attempts ?? 0) > 0
                  ? `${analytics?.behavior_stats?.first_listen_accuracy ?? 0}%`
                  : '--'}
              </p>
              <p className="mt-1 text-[11px] text-text-tertiary">
                {isVi
                  ? 'Tỷ lệ trả lời chính xác mà chỉ cần nghe duy nhất 1 lần'
                  : 'Accuracy rate on items answered after a single listen'}
              </p>
            </div>
          </div>

          {/* Top âm cần nghe lại nhiều nhất */}
          {analytics?.behavior_stats?.top_replayed_phonemes &&
            analytics.behavior_stats.top_replayed_phonemes.length > 0 && (
              <div>
                <h5 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2.5">
                  {isVi
                    ? 'Âm vị bạn thường bấm nghe lại nhiều lần nhất'
                    : 'Most Frequently Replayed Phonemes'}
                </h5>
                <div className="flex flex-wrap gap-2.5">
                  {analytics.behavior_stats.top_replayed_phonemes.map((item, idx) => {
                    const cleanP = item.phoneme.replace(/^\/+|\/+$/g, '')
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs"
                      >
                        <span className="font-mono font-bold text-primary">/{cleanP}/</span>
                        <span className="text-text-tertiary">{isVi ? 'TB:' : 'Avg:'}</span>
                        <span className="font-bold text-blue-600 dark:text-blue-400">
                          {item.avg_replays} {isVi ? 'lần' : 'x'}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-1.5 text-[11px] text-text-secondary hover:text-primary"
                          onClick={() => onNavigate(buildIpaPracticeUrl(cleanP))}
                        >
                          <RotateCcw size={11} className="mr-1" />
                          {isVi ? 'Luyện lại' : 'Practice'}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
        </Card>

        {/* Section 3: Lịch sử Luyện tập Gần đây */}
        <Card className="p-5 sm:p-6 bg-surface border-border shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
                <History size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-text-primary">
                  {isVi ? 'Lịch Sử Luyện Tập Gần Đây' : 'Recent Pronunciation History'}
                </h4>
                <p className="text-xs text-text-tertiary">
                  {isVi
                    ? 'Chi tiết kết quả các câu hỏi phát âm và nhận diện bạn đã thực hiện'
                    : 'Detailed log of your recent pronunciation and IPA identification drills'}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-text-tertiary">
              {analytics?.recent_history?.length || 0}{' '}
              {isVi ? 'câu gần nhất' : 'recent items'}
            </span>
          </div>

          {analytics?.recent_history && analytics.recent_history.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 text-text-tertiary font-semibold">
                    <th className="pb-3 font-semibold">{isVi ? 'Thời gian' : 'Timestamp'}</th>
                    <th className="pb-3 font-semibold">{isVi ? 'Dạng bài' : 'Exercise Type'}</th>
                    <th className="pb-3 font-semibold">
                      {isVi ? 'Âm mục tiêu / Từ vựng' : 'Target Phoneme / Word'}
                    </th>
                    <th className="pb-3 font-semibold">{isVi ? 'Bạn chọn' : 'Your Answer'}</th>
                    <th className="pb-3 font-semibold text-center">
                      {isVi ? 'Kết quả' : 'Result'}
                    </th>
                    <th className="pb-3 font-semibold text-center">
                      {isVi ? 'Nghe lại' : 'Replays'}
                    </th>
                    <th className="pb-3 font-semibold text-right">
                      {isVi ? 'Thời lượng' : 'Duration'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {analytics.recent_history.map((att) => {
                    const targetPhonemeStr = att.target_phonemes?.join(', ') || '—'
                    const dateStr = att.completed_at
                      ? new Date(att.completed_at).toLocaleString(isVi ? 'vi-VN' : 'en-US', {
                          timeZone: 'Asia/Ho_Chi_Minh',
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                        })
                      : '—'

                    const typeLabel = getPronunciationExerciseTypeLabel(
                      att.exercise_type,
                      isVi,
                    )

                    const hasReplays =
                      typeof att.audio_replays_count === 'number' &&
                      att.audio_replays_count > 0
                    const hasDuration =
                      typeof att.time_spent_seconds === 'number' &&
                      att.time_spent_seconds > 0

                    return (
                      <tr key={att._id} className="hover:bg-surface-subtle/50 transition">
                        <td className="py-3 text-text-tertiary whitespace-nowrap">
                          {dateStr}
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-text-secondary border border-border/60">
                            {typeLabel}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-primary">
                              {targetPhonemeStr}
                            </span>
                            {att.target_words && att.target_words.length > 0 && (
                              <span className="text-text-tertiary font-medium">
                                ({att.target_words.slice(0, 2).join(' / ')})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 font-mono font-semibold text-text-primary">
                          {att.user_answer || '—'}
                        </td>
                        <td className="py-3 text-center">
                          {att.is_correct ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                              <CheckCircle2 size={12} />
                              {isVi ? 'Đúng' : 'Correct'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                              <XCircle size={12} />
                              {isVi ? 'Sai' : 'Wrong'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-center font-semibold text-text-secondary whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            <Volume2 size={12} className="text-text-tertiary" />
                            {hasReplays
                              ? `${att.audio_replays_count} ${isVi ? 'lần' : 'x'}`
                              : '--'}
                          </span>
                        </td>
                        <td className="py-3 text-right text-text-tertiary font-medium whitespace-nowrap tabular-nums">
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            <Clock size={11} />
                            {hasDuration ? `${Math.round(att.time_spent_seconds)}s` : '--'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
              <History size={26} className="text-text-tertiary mb-2 opacity-60" />
              <p className="text-xs font-medium text-text-secondary">
                {isVi
                  ? 'Chưa có lịch sử làm bài gần đây'
                  : 'No recent pronunciation history'}
              </p>
              <p className="mt-1 text-[11px] text-text-tertiary">
                {isVi
                  ? 'Các câu hỏi phát âm bạn làm sẽ hiển thị chi tiết tại đây kèm số lần nghe và thời gian'
                  : 'Your completed pronunciation items will appear here with replay counts and response times'}
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
