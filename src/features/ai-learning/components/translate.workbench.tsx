// Bàn dịch thuật AI hiện đại với thanh đổi ngôn ngữ, chọn văn phong, khung nhập/xuất đối xứng và gợi ý câu mẫu.
'use client'

import type { KeyboardEvent } from 'react'
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Brain,
  Briefcase,
  Check,
  Clipboard,
  Copy,
  GraduationCap,
  Languages,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import type { TranslationResponse } from '@/features/ai-learning/services/ai.service'
import { useLanguage } from '@/hooks/use.language'

export interface TranslateSamplePrompt {
  tone: string
  tag: string
  tagEn?: string
  text: string
}

export interface TranslateToneOption {
  id: string
  label: string
  labelEn?: string
  icon: LucideIcon
  desc: string
  descEn?: string
}

export const TRANSLATE_SAMPLE_PROMPTS: readonly TranslateSamplePrompt[] = [
  {
    tone: 'kinh doanh',
    tag: 'Công sở & TOEIC',
    tagEn: 'Business & TOEIC',
    text: 'We are pleased to inform you that your proposal has been accepted by the board of directors.',
  },
  {
    tone: 'học thuật',
    tag: 'Học thuật & Đề thi',
    tagEn: 'Academic & Exam',
    text: 'The rapid advancement of artificial intelligence is fundamentally transforming the landscape of modern education.',
  },
  {
    tone: 'giao tiếp',
    tag: 'Giao tiếp hàng ngày',
    tagEn: 'Daily Conversation',
    text: 'Could you please give me a hand with this task when you get a chance? I really appreciate your help.',
  },
  {
    tone: 'trang trọng',
    tag: 'Thư tín trang trọng',
    tagEn: 'Formal Correspondence',
    text: 'Please do not hesitate to contact our customer support team should you require any further assistance.',
  },
]

export const TRANSLATE_TONE_OPTIONS: readonly TranslateToneOption[] = [
  {
    id: 'học thuật',
    label: 'Học thuật',
    labelEn: 'Academic',
    icon: GraduationCap,
    desc: 'Chuẩn học thuật, bài thi',
    descEn: 'Academic & exam standard',
  },
  {
    id: 'giao tiếp',
    label: 'Tự nhiên',
    labelEn: 'Natural',
    icon: MessageSquare,
    desc: 'Giao tiếp đời sống thân mật',
    descEn: 'Casual everyday conversation',
  },
  {
    id: 'kinh doanh',
    label: 'Công sở',
    labelEn: 'Business',
    icon: Briefcase,
    desc: 'Văn phong kinh doanh, TOEIC',
    descEn: 'Business & TOEIC style',
  },
  {
    id: 'trang trọng',
    label: 'Trang trọng',
    labelEn: 'Formal',
    icon: ShieldCheck,
    desc: 'Thư từ, hợp đồng, lễ nghi',
    descEn: 'Letters, contracts & official tone',
  },
]

export interface TranslateWorkbenchProps {
  sourceText: string
  sourceLang: 'en' | 'vi'
  targetLang: 'en' | 'vi'
  requestedTone: string
  isLoading: boolean
  isPremiumUser: boolean
  isOutOfQuota: boolean
  wordCount: number
  charCount: number
  result: TranslationResponse | null
  hasCopied: boolean
  isSpeakingSource: boolean
  isSpeakingTarget: boolean
  onChangeSourceText: (value: string) => void
  onSwapLanguages: () => void
  onSelectTone: (toneId: string) => void
  onSelectSample: (sample: TranslateSamplePrompt) => void
  onPaste: () => void
  onClear: () => void
  onSpeak: (text: string, lang: 'en' | 'vi', type: 'source' | 'target') => void
  onCopy: (text: string) => void
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onTranslate: () => void
}

const FREE_CHAR_LIMIT = 3500

export function TranslateWorkbench({
  sourceText,
  sourceLang,
  targetLang,
  requestedTone,
  isLoading,
  isPremiumUser,
  isOutOfQuota,
  wordCount,
  charCount,
  result,
  hasCopied,
  isSpeakingSource,
  isSpeakingTarget,
  onChangeSourceText,
  onSwapLanguages,
  onSelectTone,
  onSelectSample,
  onPaste,
  onClear,
  onSpeak,
  onCopy,
  onKeyDown,
  onTranslate,
}: TranslateWorkbenchProps) {
  const { isVietnamese: isVi } = useLanguage()
  const activeTone =
    TRANSLATE_TONE_OPTIONS.find((item) => item.id === requestedTone) ||
    TRANSLATE_TONE_OPTIONS[0]
  const activeToneLabel = isVi ? activeTone.label : activeTone.labelEn || activeTone.label
  const activeToneDesc = isVi ? activeTone.desc : activeTone.descEn || activeTone.desc
  const isOverCharLimit = !isPremiumUser && charCount > FREE_CHAR_LIMIT
  const charPercent = Math.min(100, Math.round((charCount / FREE_CHAR_LIMIT) * 100))

  return (
    <section
      aria-label={isVi ? 'Khung dịch thuật AI' : 'AI Translation Workbench'}
      className="overflow-hidden rounded-[26px] border border-border/85 bg-card shadow-md shadow-slate-900/[0.04]"
    >
      <div className="h-1 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />

      <div className="flex flex-col justify-between gap-3 border-b border-border/75 bg-surface-subtle/60 px-4 py-3 sm:px-6 xl:flex-row xl:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-2xl border border-border/90 bg-card px-3.5 py-2 shadow-2xs">
            <span className="inline-flex h-5 w-7 items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-black tracking-wider text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              {sourceLang === 'en' ? 'EN' : 'VI'}
            </span>
            <span className="text-xs font-extrabold text-text-primary sm:text-[13px]">
              {sourceLang === 'en'
                ? isVi
                  ? 'Tiếng Anh'
                  : 'English'
                : isVi
                  ? 'Tiếng Việt'
                  : 'Vietnamese'}
            </span>
          </div>

          <button
            type="button"
            onClick={onSwapLanguages}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/90 bg-card text-text-secondary shadow-2xs transition-all duration-300 hover:rotate-180 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
            title={isVi ? 'Đổi chiều ngôn ngữ' : 'Swap languages'}
            aria-label={isVi ? 'Đổi chiều ngôn ngữ' : 'Swap languages'}
          >
            <ArrowRightLeft size={14} />
          </button>

          <div className="inline-flex items-center gap-2 rounded-2xl border border-indigo-200/90 bg-indigo-50/60 px-3.5 py-2 shadow-2xs dark:border-indigo-800/60 dark:bg-indigo-950/40">
            <span className="inline-flex h-5 w-7 items-center justify-center rounded-md bg-indigo-600 text-[10.5px] font-black tracking-wider text-white">
              {targetLang === 'vi' ? 'VI' : 'EN'}
            </span>
            <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 sm:text-[13px]">
              {targetLang === 'vi'
                ? isVi
                  ? 'Tiếng Việt'
                  : 'Vietnamese'
                : isVi
                  ? 'Tiếng Anh'
                  : 'English'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 hidden text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary md:inline">
            {isVi ? 'Văn phong' : 'Tone'}
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-border/80 bg-card/85 p-1 shadow-2xs">
            {TRANSLATE_TONE_OPTIONS.map((tone) => {
              const ToneIcon = tone.icon
              const isActive = requestedTone === tone.id
              return (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => onSelectTone(tone.id)}
                  title={isVi ? tone.desc : tone.descEn || tone.desc}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm'
                      : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                  }`}
                >
                  <ToneIcon size={13} />
                  <span>{isVi ? tone.label : tone.labelEn || tone.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-border/80 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex min-h-[260px] flex-col justify-between bg-card p-5 sm:min-h-[295px] sm:p-6">
          <div className="flex flex-1 flex-col space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <BookOpen size={13} />
                </span>
                <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-text-secondary">
                  {isVi ? 'Văn bản gốc' : 'Source Text'}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onPaste}
                  className="inline-flex items-center gap-1 rounded-lg border border-border/75 bg-surface-subtle/60 px-2.5 py-1 text-[11px] font-semibold text-text-secondary transition hover:border-indigo-300 hover:bg-card hover:text-primary cursor-pointer"
                  title={isVi ? 'Dán từ Clipboard' : 'Paste from Clipboard'}
                >
                  <Clipboard size={12} />
                  <span className="hidden sm:inline">{isVi ? 'Dán' : 'Paste'}</span>
                </button>

                {sourceText && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSpeak(sourceText, sourceLang, 'source')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        isSpeakingSource
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-border/75 bg-surface-subtle/60 text-text-secondary hover:border-indigo-300 hover:bg-card hover:text-primary'
                      }`}
                      title={isVi ? 'Nghe phát âm' : 'Listen'}
                    >
                      <Volume2
                        size={12}
                        className={isSpeakingSource ? 'animate-pulse' : ''}
                      />
                      <span className="hidden sm:inline">{isVi ? 'Nghe' : 'Listen'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onClear}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border/75 bg-surface-subtle/60 text-text-tertiary transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                      title={isVi ? 'Xóa văn bản' : 'Clear text'}
                      aria-label={isVi ? 'Xóa văn bản' : 'Clear text'}
                    >
                      <Trash2 size={12} />
                    </button>
                  </>
                )}
              </div>
            </div>

            <textarea
              rows={6}
              value={sourceText}
              onChange={(event) => onChangeSourceText(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={
                isVi
                  ? 'Nhập câu tiếng Anh, đoạn văn bản hoặc dán nội dung bài thi cần dịch ngữ cảnh...'
                  : 'Enter an English sentence, paragraph, or paste exam text for contextual translation...'
              }
              className="w-full flex-1 resize-none border-0 bg-transparent text-[15.5px] font-medium leading-[1.8] text-text-primary outline-none placeholder:font-normal placeholder:text-text-tertiary focus:ring-0 sm:text-[16.5px]"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 text-[11.5px] text-text-tertiary">
            <div className="flex items-center gap-3">
              <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-text-secondary tabular-nums">
                {wordCount} {isVi ? 'từ' : 'words'}
              </span>
              <div className="flex items-center gap-2">
                <span
                  className={`font-semibold tabular-nums ${
                    isOverCharLimit ? 'font-extrabold text-rose-600' : ''
                  }`}
                >
                  {charCount.toLocaleString(isVi ? 'vi-VN' : 'en-US')} /{' '}
                  {isVi ? '3.500 ký tự' : '3,500 chars'}
                </span>
                <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-border/70 sm:block">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isOverCharLimit ? 'bg-rose-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${charPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <span className="hidden items-center gap-1 text-[11px] sm:inline-flex">
              <span>{isVi ? 'Nhấn' : 'Press'}</span>
              <kbd className="rounded-md border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-bold text-text-secondary">
                Ctrl + Enter
              </kbd>
              <span>{isVi ? 'để dịch' : 'to translate'}</span>
            </span>
          </div>
        </div>

        <div className="flex min-h-[260px] flex-col justify-between bg-gradient-to-br from-indigo-50/45 via-surface-subtle/35 to-violet-50/35 p-5 sm:min-h-[295px] sm:p-6 dark:from-indigo-950/25 dark:via-surface-subtle/20 dark:to-violet-950/20">
          <div className="flex flex-1 flex-col space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-2xs">
                  <Sparkles size={13} />
                </span>
                <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  {isVi ? 'Bản dịch AI' : 'AI Translation'}
                </span>
                <span className="rounded-full border border-indigo-200/90 bg-card/85 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-700 dark:border-indigo-800/60 dark:text-indigo-300">
                  {activeToneLabel}
                </span>
              </div>

              {result?.translated_text && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSpeak(result.translated_text, targetLang, 'target')
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      isSpeakingTarget
                        ? 'border-indigo-300 bg-indigo-100/80 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                        : 'border-border/80 bg-card text-text-secondary hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                    title={isVi ? 'Nghe phát âm bản dịch' : 'Listen to translation'}
                  >
                    <Volume2
                      size={12}
                      className={isSpeakingTarget ? 'animate-pulse' : ''}
                    />
                    <span>{isVi ? 'Nghe' : 'Listen'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCopy(result.translated_text)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      hasCopied
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-border/80 bg-card text-text-secondary hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                    title={isVi ? 'Sao chép bản dịch' : 'Copy translation'}
                  >
                    {hasCopied ? <Check size={12} /> : <Copy size={12} />}
                    <span>
                      {hasCopied
                        ? isVi
                          ? 'Đã chép'
                          : 'Copied'
                        : isVi
                          ? 'Sao chép'
                          : 'Copy'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {isLoading ? (
              <div className="flex flex-1 flex-col justify-center space-y-3 py-4">
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-4 w-4/5 rounded-lg bg-indigo-500/20" />
                  <div className="h-4 w-full rounded-lg bg-indigo-500/15" />
                  <div className="h-4 w-2/3 rounded-lg bg-indigo-500/10" />
                </div>
                <div className="inline-flex items-center gap-2 pt-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  <Sparkles size={14} className="animate-spin" />
                  <span>
                    {isVi
                      ? 'AI đang phân tích sắc thái ngữ cảnh & biên dịch...'
                      : 'AI is analyzing contextual nuances & translating...'}
                  </span>
                </div>
              </div>
            ) : result?.translated_text ? (
              <div className="flex-1 pt-0.5">
                <p className="whitespace-pre-wrap text-[15.5px] font-semibold leading-[1.8] text-text-primary select-text sm:text-[16.5px]">
                  {result.translated_text}
                </p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-5 text-center space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-200/80 bg-card text-indigo-600 shadow-xs dark:border-indigo-800/60 dark:text-indigo-400">
                  <Languages size={22} />
                </div>
                <div className="max-w-sm space-y-1">
                  <p className="text-sm font-extrabold text-text-primary">
                    {isVi
                      ? 'Sẵn sàng biên dịch ngữ cảnh'
                      : 'Ready for contextual translation'}
                  </p>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    {isVi ? (
                      <>
                        Bấm <strong className="text-primary">Dịch Ngay Với AI</strong>{' '}
                        để nhận bản dịch tự nhiên theo văn phong{' '}
                        <strong>{activeToneLabel}</strong> kèm giải thích chi tiết.
                      </>
                    ) : (
                      <>
                        Click <strong className="text-primary">Translate with AI</strong>{' '}
                        for a natural <strong>{activeToneLabel}</strong> translation with detailed explanations.
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-text-secondary">
                  <span className="rounded-full border border-border/80 bg-card/90 px-3 py-1">
                    {isVi ? 'Sát ngữ cảnh & văn phong' : 'Context & tone aware'}
                  </span>
                  <span className="rounded-full border border-border/80 bg-card/90 px-3 py-1">
                    {isVi ? 'Bóc tách từ vựng' : 'Vocabulary breakdown'}
                  </span>
                  <span className="rounded-full border border-border/80 bg-card/90 px-3 py-1">
                    {isVi ? 'Phân tích ngữ pháp' : 'Grammar analysis'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11.5px] text-text-tertiary">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Brain size={13} className="text-indigo-500" />
              <span>LingoSphere Contextual Core</span>
            </span>
            {result ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Check size={11} strokeWidth={3} />
                <span>{isVi ? 'Hoàn tất' : 'Done'}</span>
              </span>
            ) : (
              <span className="text-[11px] font-medium text-text-tertiary">
                {activeToneDesc}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-stretch justify-between gap-3 border-t border-border/80 bg-surface-subtle/55 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
            {isVi ? 'Câu mẫu nhanh:' : 'Quick Samples:'}
          </span>
          {TRANSLATE_SAMPLE_PROMPTS.map((sample, idx) => {
            const isSelectedSample = sourceText.trim() === sample.text.trim()
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectSample(sample)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSelectedSample
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 shadow-2xs dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'border-border/85 bg-card text-text-secondary hover:border-indigo-300 hover:text-indigo-700'
                }`}
              >
                {isVi ? sample.tag : sample.tagEn || sample.tag}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={onTranslate}
          disabled={isLoading || !sourceText.trim() || isOutOfQuota}
          className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] via-[#3441DC] to-[#4f46e5] px-6 text-sm font-extrabold text-white shadow-lg shadow-indigo-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Sparkles size={15} className="animate-spin" />
              <span>{isVi ? 'Đang dịch thuật...' : 'Translating...'}</span>
            </>
          ) : (
            <>
              <Sparkles size={15} />
              <span>{isVi ? 'Dịch Ngay Với AI' : 'Translate with AI'}</span>
              <ArrowRight
                size={15}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </>
          )}
        </button>
      </div>
    </section>
  )
}
