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

export interface TranslateSamplePrompt {
  tone: string
  tag: string
  text: string
}

export interface TranslateToneOption {
  id: string
  label: string
  icon: LucideIcon
  desc: string
}

export const TRANSLATE_SAMPLE_PROMPTS: readonly TranslateSamplePrompt[] = [
  {
    tone: 'kinh doanh',
    tag: 'Công sở & TOEIC',
    text: 'We are pleased to inform you that your proposal has been accepted by the board of directors.',
  },
  {
    tone: 'học thuật',
    tag: 'Học thuật & Đề thi',
    text: 'The rapid advancement of artificial intelligence is fundamentally transforming the landscape of modern education.',
  },
  {
    tone: 'giao tiếp',
    tag: 'Giao tiếp hàng ngày',
    text: 'Could you please give me a hand with this task when you get a chance? I really appreciate your help.',
  },
  {
    tone: 'trang trọng',
    tag: 'Thư tín trang trọng',
    text: 'Please do not hesitate to contact our customer support team should you require any further assistance.',
  },
]

export const TRANSLATE_TONE_OPTIONS: readonly TranslateToneOption[] = [
  {
    id: 'học thuật',
    label: 'Học thuật',
    icon: GraduationCap,
    desc: 'Chuẩn học thuật, bài thi',
  },
  {
    id: 'giao tiếp',
    label: 'Tự nhiên',
    icon: MessageSquare,
    desc: 'Giao tiếp đời sống thân mật',
  },
  {
    id: 'kinh doanh',
    label: 'Công sở',
    icon: Briefcase,
    desc: 'Văn phong kinh doanh, TOEIC',
  },
  {
    id: 'trang trọng',
    label: 'Trang trọng',
    icon: ShieldCheck,
    desc: 'Thư từ, hợp đồng, lễ nghi',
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
  const activeTone =
    TRANSLATE_TONE_OPTIONS.find((item) => item.id === requestedTone) ||
    TRANSLATE_TONE_OPTIONS[0]
  const isOverCharLimit = !isPremiumUser && charCount > FREE_CHAR_LIMIT
  const charPercent = Math.min(100, Math.round((charCount / FREE_CHAR_LIMIT) * 100))

  return (
    <section
      aria-label="Khung dịch thuật AI"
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
              {sourceLang === 'en' ? 'Tiếng Anh' : 'Tiếng Việt'}
            </span>
          </div>

          <button
            type="button"
            onClick={onSwapLanguages}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/90 bg-card text-text-secondary shadow-2xs transition-all duration-300 hover:rotate-180 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
            title="Đổi chiều ngôn ngữ"
            aria-label="Đổi chiều ngôn ngữ"
          >
            <ArrowRightLeft size={14} />
          </button>

          <div className="inline-flex items-center gap-2 rounded-2xl border border-indigo-200/90 bg-indigo-50/60 px-3.5 py-2 shadow-2xs dark:border-indigo-800/60 dark:bg-indigo-950/40">
            <span className="inline-flex h-5 w-7 items-center justify-center rounded-md bg-indigo-600 text-[10.5px] font-black tracking-wider text-white">
              {targetLang === 'vi' ? 'VI' : 'EN'}
            </span>
            <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 sm:text-[13px]">
              {targetLang === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 hidden text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary md:inline">
            Văn phong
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
                  title={tone.desc}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm'
                      : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                  }`}
                >
                  <ToneIcon size={13} />
                  <span>{tone.label}</span>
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
                  Văn bản gốc
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onPaste}
                  className="inline-flex items-center gap-1 rounded-lg border border-border/75 bg-surface-subtle/60 px-2.5 py-1 text-[11px] font-semibold text-text-secondary transition hover:border-indigo-300 hover:bg-card hover:text-primary cursor-pointer"
                  title="Dán từ Clipboard"
                >
                  <Clipboard size={12} />
                  <span className="hidden sm:inline">Dán</span>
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
                      title="Nghe phát âm"
                    >
                      <Volume2
                        size={12}
                        className={isSpeakingSource ? 'animate-pulse' : ''}
                      />
                      <span className="hidden sm:inline">Nghe</span>
                    </button>

                    <button
                      type="button"
                      onClick={onClear}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border/75 bg-surface-subtle/60 text-text-tertiary transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Xóa văn bản"
                      aria-label="Xóa văn bản"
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
              placeholder="Nhập câu tiếng Anh, đoạn văn bản hoặc dán nội dung bài thi cần dịch ngữ cảnh..."
              className="w-full flex-1 resize-none border-0 bg-transparent text-[15.5px] font-medium leading-[1.8] text-text-primary outline-none placeholder:font-normal placeholder:text-text-tertiary focus:ring-0 sm:text-[16.5px]"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 text-[11.5px] text-text-tertiary">
            <div className="flex items-center gap-3">
              <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-text-secondary tabular-nums">
                {wordCount} từ
              </span>
              <div className="flex items-center gap-2">
                <span
                  className={`font-semibold tabular-nums ${
                    isOverCharLimit ? 'font-extrabold text-rose-600' : ''
                  }`}
                >
                  {charCount.toLocaleString('vi-VN')} / 3.500 ký tự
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
              <span>Nhấn</span>
              <kbd className="rounded-md border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-bold text-text-secondary">
                Ctrl + Enter
              </kbd>
              <span>để dịch</span>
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
                  Bản dịch AI
                </span>
                <span className="rounded-full border border-indigo-200/90 bg-card/85 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-700 dark:border-indigo-800/60 dark:text-indigo-300">
                  {activeTone.label}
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
                    title="Nghe phát âm bản dịch"
                  >
                    <Volume2
                      size={12}
                      className={isSpeakingTarget ? 'animate-pulse' : ''}
                    />
                    <span>Nghe</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCopy(result.translated_text)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      hasCopied
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-border/80 bg-card text-text-secondary hover:border-indigo-300 hover:text-indigo-700'
                    }`}
                    title="Sao chép bản dịch"
                  >
                    {hasCopied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{hasCopied ? 'Đã chép' : 'Sao chép'}</span>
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
                    AI đang phân tích sắc thái ngữ cảnh & biên dịch...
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
                    Sẵn sàng biên dịch ngữ cảnh
                  </p>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    Bấm <strong className="text-primary">Dịch Ngay Với AI</strong>{' '}
                    để nhận bản dịch tự nhiên theo văn phong{' '}
                    <strong>{activeTone.label}</strong> kèm giải thích chi tiết.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-text-secondary">
                  <span className="rounded-full border border-border/80 bg-card/90 px-3 py-1">
                    Sát ngữ cảnh & văn phong
                  </span>
                  <span className="rounded-full border border-border/80 bg-card/90 px-3 py-1">
                    Bóc tách từ vựng
                  </span>
                  <span className="rounded-full border border-border/80 bg-card/90 px-3 py-1">
                    Phân tích ngữ pháp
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
                <span>Hoàn tất</span>
              </span>
            ) : (
              <span className="text-[11px] font-medium text-text-tertiary">
                {activeTone.desc}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-stretch justify-between gap-3 border-t border-border/80 bg-surface-subtle/55 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
            Câu mẫu nhanh:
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
                {sample.tag}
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
              <span>Đang dịch thuật...</span>
            </>
          ) : (
            <>
              <Sparkles size={15} />
              <span>Dịch Ngay Với AI</span>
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
