// Trang ứng dụng dịch thuật AI ngữ cảnh thông minh và phân tích ngữ pháp.
'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import {
  Sparkles,
  ArrowRightLeft,
  Volume2,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  Clipboard,
  BookOpen,
  Lightbulb,
  Award,
  Zap,
  Clock,
  ShieldCheck,
  Brain,
  Layers,
  GraduationCap,
  MessageSquare,
  Briefcase,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/button'
import {
  aiService,
  type TranslationResponse,
  type UserAiQuotaSummary,
  type AiTranslationHistoryItem,
} from '@/features/ai-learning/services/ai.service'
import { useAiQuotaQuery, useAiTranslationsQuery } from '@/features/ai-learning/hooks/use.ai.query'
import { aiKeys } from '@/features/ai-learning/keys/ai.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { formatDate } from '@/lib/format'

const SAMPLE_PROMPTS = [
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

const TONE_OPTIONS = [
  { id: 'học thuật', label: 'Học thuật', icon: GraduationCap, desc: 'Chuẩn học thuật, bài thi' },
  { id: 'giao tiếp', label: 'Tự nhiên', icon: MessageSquare, desc: 'Giao tiếp đời sống thân mật' },
  { id: 'kinh doanh', label: 'Công sở', icon: Briefcase, desc: 'Văn phong kinh doanh, TOEIC' },
  { id: 'trang trọng', label: 'Trang trọng', icon: ShieldCheck, desc: 'Thư từ, hợp đồng, lễ nghi' },
]

export default function AiTranslationAppPage() {
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const { data: quota } = useAiQuotaQuery()
  const { data: translationHistory = [] } = useAiTranslationsQuery(Boolean(user))

  const [sourceText, setSourceText] = useState<string>(
    'The rapid advancement of artificial intelligence is fundamentally transforming the landscape of modern education.',
  )
  const [sourceLang, setSourceLang] = useState<'en' | 'vi'>('en')
  const [targetLang, setTargetLang] = useState<'en' | 'vi'>('vi')
  const [requestedTone, setRequestedTone] = useState<string>('học thuật')
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [result, setResult] = useState<TranslationResponse | null>(null)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [hasCopied, setHasCopied] = useState<boolean>(false)
  const [isSpeakingSource, setIsSpeakingSource] = useState<boolean>(false)
  const [isSpeakingTarget, setIsSpeakingTarget] = useState<boolean>(false)

  const isPremiumUser = Boolean(user?.is_premium || quota?.is_premium)
  const transRemaining = quota ? (isPremiumUser ? 999999 : quota.translation.remaining) : 5
  const isOutOfQuota = !isPremiumUser && transRemaining <= 0

  const wordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0
  const charCount = sourceText.length

  const handleTranslate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!sourceText.trim() || isLoading) return

    if (isOutOfQuota) {
      setErrorBanner('Bạn đã sử dụng hết 5 lượt dịch thuật miễn phí. Vui lòng nâng cấp gói Premium để dịch thuật không giới hạn!')
      return
    }

    if (!isPremiumUser && sourceText.length > 3500) {
      setErrorBanner('Văn bản vượt quá giới hạn 1.000 tokens (~3.500 ký tự) của gói Miễn phí. Vui lòng rút gọn nội dung hoặc nâng cấp VIP.')
      return
    }

    setIsLoading(true)
    setErrorBanner(null)

    try {
      const res = await aiService.translate({
        text: sourceText,
        source_lang: sourceLang,
        target_lang: targetLang,
        requested_tone: requestedTone,
      })
      if (res && res.translated_text) {
        setResult(res)
        queryClient.invalidateQueries({ queryKey: aiKeys.translations() })
        if (res.quota) {
          queryClient.setQueryData(aiKeys.quota(), (prev: UserAiQuotaSummary | undefined) =>
            prev
              ? {
                  ...prev,
                  is_premium: res.quota!.is_premium,
                  translation: {
                    ...prev.translation,
                    remaining: res.quota!.remaining,
                    used: (prev.translation.used || 0) + 1,
                  },
                }
              : prev
          )
        } else {
          queryClient.invalidateQueries({ queryKey: aiKeys.quota() })
        }
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err || '')
      if (errMsg.includes('hết') || errMsg.includes('Premium') || errMsg.includes('hạn ngạch') || errMsg.includes('1.000 tokens')) {
        setErrorBanner(errMsg)
      } else {
        setErrorBanner('Dịch vụ AI đang bận hoặc xảy ra lỗi kết nối. Vui lòng thử lại sau.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleSwapLanguages = () => {
    const prevSrc = sourceLang
    const prevTgt = targetLang
    setSourceLang(prevTgt)
    setTargetLang(prevSrc)
    if (result?.translated_text) {
      setSourceText(result.translated_text)
      setResult(null)
    }
  }

  const handleCopy = (text: string) => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setHasCopied(true)
    toast.success('Đã sao chép bản dịch vào clipboard')
    setTimeout(() => setHasCopied(false), 2000)
  }

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        setSourceText(text)
        toast.success('Đã dán nội dung từ clipboard')
      }
    } catch {
      toast.error('Không thể truy cập clipboard của trình duyệt')
    }
  }

  const handleSpeak = (text: string, lang: 'en' | 'vi', type: 'source' | 'target') => {
    if (!('speechSynthesis' in window) || !text) return
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang === 'en' ? 'en-US' : 'vi-VN'
    utterance.rate = 0.95

    if (type === 'source') {
      setIsSpeakingSource(true)
      utterance.onend = () => setIsSpeakingSource(false)
      utterance.onerror = () => setIsSpeakingSource(false)
    } else {
      setIsSpeakingTarget(true)
      utterance.onend = () => setIsSpeakingTarget(false)
      utterance.onerror = () => setIsSpeakingTarget(false)
    }

    window.speechSynthesis.speak(utterance)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      handleTranslate()
    }
  }

  const handleSelectHistory = (item: AiTranslationHistoryItem) => {
    setSourceText(item.source_text)
    setSourceLang(item.source_language === 'vi' ? 'vi' : 'en')
    setTargetLang(item.target_language === 'vi' ? 'vi' : 'en')
    setResult({
      translated_text: item.translated_text,
      context_explanation: item.context_explanation,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    toast.success('Đã tải lại bản dịch từ lịch sử')
  }

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-7">
      <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/20 via-surface to-teal-950/20 p-6 sm:p-8 shadow-xl backdrop-blur-md">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                <Sparkles size={12} className="text-emerald-500" />
                <span>LINGOSPHERE AI ENGINE</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle px-3 py-1 text-[11px] font-semibold text-text-secondary border border-border">
                <LanguagesIcon className="w-3.5 h-3.5 text-primary" />
                <span>Song ngữ Anh ⇋ Việt</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
              Dịch Thuật Song Ngữ Thông Minh
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              Dịch thuật bám sát ngữ cảnh thực tế, tự động phân tích cấu trúc ngữ pháp chuyên sâu và bóc tách từ vựng trọng tâm TOEIC/IELTS cho từng câu dịch.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            {isPremiumUser ? (
              <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500/15 to-yellow-500/10 border border-amber-500/40 text-amber-600 dark:text-amber-300 text-xs font-bold shadow-xs">
                <Award size={16} className="text-amber-500" />
                <span>VIP Premium • Dịch không giới hạn</span>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-semibold shadow-xs ${
                  transRemaining > 1
                    ? 'bg-surface-subtle border-border text-text-secondary'
                    : 'bg-destructive/10 border-destructive/30 text-destructive'
                }`}>
                  <Zap size={14} className={transRemaining > 1 ? 'text-primary' : 'text-destructive'} />
                  <span>Còn {Math.max(0, transRemaining)}/5 lượt miễn phí (1k tokens)</span>
                </div>
                <Link href="/settings">
                  <Button size="sm" className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs gap-1.5 shadow-md shadow-amber-950/20 cursor-pointer">
                    <Sparkles size={13} />
                    Nâng cấp VIP
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {errorBanner && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="text-amber-500 shrink-0" />
            <span className="font-medium leading-relaxed">{errorBanner}</span>
          </div>
          <Link href="/settings" className="shrink-0">
            <Button size="sm" className="h-8 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer">
              Nâng cấp VIP ngay
            </Button>
          </Link>
        </div>
      )}

      <div className="rounded-3xl bg-surface border border-border/80 shadow-xl overflow-hidden transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border/70 bg-surface-subtle/80 px-5 py-3.5 gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border shadow-xs text-xs font-bold text-text-primary">
              <span className="text-sm">{sourceLang === 'en' ? '🇺🇸' : '🇻🇳'}</span>
              <span>{sourceLang === 'en' ? 'Tiếng Anh' : 'Tiếng Việt'}</span>
            </div>

            <button
              type="button"
              onClick={handleSwapLanguages}
              className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-primary hover:border-primary/50 transition-all cursor-pointer hover:rotate-180 duration-300 shadow-xs"
              title="Đổi chiều ngôn ngữ (Swap)"
            >
              <ArrowRightLeft size={14} />
            </button>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border shadow-xs text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <span className="text-sm">{targetLang === 'vi' ? '🇻🇳' : '🇺🇸'}</span>
              <span>{targetLang === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh'}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[11px] font-bold text-text-tertiary uppercase mr-1 hidden md:inline">
              Văn phong:
            </span>
            {TONE_OPTIONS.map((t) => {
              const IconComp = t.icon
              const isActive = requestedTone === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRequestedTone(t.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-surface border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                  title={t.desc}
                >
                  <IconComp size={12} />
                  <span>{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border">
          <div className="p-5 sm:p-6 space-y-3 flex flex-col justify-between min-h-[300px]">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border/40 pb-2">
                <span className="text-xs font-bold text-text-tertiary uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen size={13} className="text-emerald-500" />
                  <span>Văn bản gốc</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePaste}
                    className="p-1.5 rounded-lg text-text-tertiary hover:text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
                    title="Dán từ Clipboard"
                  >
                    <Clipboard size={14} />
                  </button>
                  {sourceText && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSpeak(sourceText, sourceLang, 'source')}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          isSpeakingSource ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' : 'text-text-tertiary hover:text-primary hover:bg-surface-subtle'
                        }`}
                        title="Nghe phát âm"
                      >
                        <Volume2 size={14} className={isSpeakingSource ? 'animate-pulse' : ''} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSourceText('')}
                        className="p-1.5 rounded-lg text-text-tertiary hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        title="Xóa văn bản"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <textarea
                rows={7}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhập câu tiếng Anh, đoạn văn bản, hoặc dán nội dung bài thi cần dịch thuật..."
                className="w-full bg-transparent border-0 outline-none text-sm text-text-primary placeholder:text-text-tertiary resize-none focus:ring-0 leading-relaxed font-normal"
              />
            </div>

            <div className="pt-3 border-t border-border/40 flex items-center justify-between text-[11px] text-text-tertiary">
              <div className="flex items-center gap-3">
                <span>{wordCount} từ</span>
                <span>•</span>
                <span className={sourceText.length > 3500 && !isPremiumUser ? 'text-destructive font-bold' : ''}>
                  {charCount}/3500 ký tự
                </span>
              </div>
              <span className="hidden sm:inline text-text-tertiary/80">
                Nhấn <kbd className="px-1.5 py-0.5 rounded-md bg-surface-subtle border border-border font-mono text-[10px]">Ctrl + Enter</kbd> để dịch
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 bg-surface-subtle/30 space-y-3 flex flex-col justify-between min-h-[300px]">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border/40 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles size={13} />
                    <span>Bản dịch AI</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800">
                    Contextual AI
                  </span>
                </div>

                {result?.translated_text && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleSpeak(result.translated_text, targetLang, 'target')}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isSpeakingTarget ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' : 'text-text-tertiary hover:text-primary hover:bg-surface'
                      }`}
                      title="Nghe phát âm bản dịch"
                    >
                      <Volume2 size={14} className={isSpeakingTarget ? 'animate-pulse' : ''} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(result.translated_text)}
                      className="p-1.5 rounded-lg text-text-tertiary hover:text-emerald-600 hover:bg-surface transition-colors cursor-pointer"
                      title="Sao chép bản dịch"
                    >
                      {hasCopied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                  </div>
                )}
              </div>

              {isLoading ? (
                <div className="space-y-3 py-6 animate-pulse">
                  <div className="h-4 bg-emerald-500/20 rounded-md w-3/4" />
                  <div className="h-4 bg-emerald-500/15 rounded-md w-full" />
                  <div className="h-4 bg-emerald-500/10 rounded-md w-5/6" />
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium pt-2 flex items-center gap-1.5">
                    <Sparkles size={12} className="animate-spin" />
                    <span>AI đang phân tích ngữ cảnh và biên dịch thông minh...</span>
                  </p>
                </div>
              ) : result?.translated_text ? (
                <p className="text-sm font-medium text-text-primary leading-relaxed whitespace-pre-wrap select-text">
                  {result.translated_text}
                </p>
              ) : (
                <div className="py-10 text-center space-y-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                    <LanguagesIcon className="w-5 h-5" />
                  </div>
                  <p className="text-xs text-text-tertiary max-w-xs mx-auto leading-relaxed">
                    Kết quả dịch tự nhiên kèm phân tích từ vựng và ngữ pháp sẽ hiển thị tại đây.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-border/40 flex items-center justify-between text-[11px] text-text-tertiary">
              <span className="flex items-center gap-1">
                <Brain size={12} className="text-primary" />
                <span>Mô hình LingoSphere Contextual Core</span>
              </span>
              {result && (
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  ✓ Hoàn tất
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-border bg-surface-subtle/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[11px] font-bold text-text-tertiary shrink-0">
              Gợi ý câu mẫu:
            </span>
            {SAMPLE_PROMPTS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSourceText(p.text)
                  setRequestedTone(p.tone)
                  setSourceLang('en')
                  setTargetLang('vi')
                }}
                className="shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-surface border border-border hover:border-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer text-text-secondary"
              >
                {p.tag}
              </button>
            ))}
          </div>

          <Button
            onClick={() => handleTranslate()}
            disabled={isLoading || !sourceText.trim() || isOutOfQuota}
            size="lg"
            className="rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-extrabold text-xs sm:text-sm px-7 py-3 shadow-lg shadow-emerald-900/25 transition-all cursor-pointer group shrink-0 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Sparkles size={16} className="animate-spin" />
                <span>Đang dịch thuật...</span>
              </>
            ) : (
              <>
                <span>Dịch Ngay Với AI</span>
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </div>
      </div>

      {result && (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {result.context_explanation && (
            <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-surface to-teal-500/10 p-5 sm:p-6 shadow-md space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Lightbulb size={18} />
                <h3 className="text-sm font-bold uppercase tracking-wider">
                  Ngữ cảnh & Dụng ý câu dịch
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-text-primary leading-relaxed pl-6 font-medium">
                {result.context_explanation}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {result.key_vocabulary && result.key_vocabulary.length > 0 && (
              <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-md space-y-4">
                <div className="flex items-center justify-between border-b border-border/70 pb-3">
                  <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
                    <BookOpen size={16} className="text-emerald-500" />
                    <span>Từ Vựng Trọng Tâm Trong Câu</span>
                  </h4>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800">
                    {result.key_vocabulary.length} từ
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {result.key_vocabulary.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-surface-subtle/80 border border-border/80 flex items-start justify-between gap-2 hover:border-emerald-500/40 transition-colors"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black text-text-primary">{item.word}</span>
                          {item.part_of_speech && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              {item.part_of_speech}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-secondary leading-snug">{item.meaning}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSpeak(item.word, 'en', 'source')}
                        className="p-1 text-text-tertiary hover:text-emerald-600 transition-colors cursor-pointer shrink-0"
                        title="Phát âm từ vựng"
                      >
                        <Volume2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.grammar_notes && result.grammar_notes.length > 0 && (
              <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-md space-y-4">
                <div className="flex items-center justify-between border-b border-border/70 pb-3">
                  <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
                    <ShieldCheck size={16} className="text-teal-500" />
                    <span>Phân Tích Cấu Trúc Ngữ Pháp</span>
                  </h4>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300/60 dark:border-teal-800">
                    Ngữ pháp bài thi
                  </span>
                </div>

                <div className="space-y-2.5">
                  {result.grammar_notes.map((note, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-surface-subtle/80 border border-border/80 text-xs text-text-secondary flex items-start gap-2.5 leading-relaxed"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-teal-600 dark:text-teal-400 font-bold text-[11px] mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-text-primary font-medium">{note}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {translationHistory.length > 0 && (
        <div className="rounded-3xl bg-surface border border-border p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between border-b border-border/70 pb-3">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-emerald-500" />
              <h3 className="text-base font-bold text-text-primary">
                Lịch Sử Dịch Gần Đây
              </h3>
            </div>
            <span className="text-xs text-text-tertiary">
              {translationHistory.length} bản dịch đã lưu
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {translationHistory.slice(0, 6).map((item) => (
              <div
                key={item._id}
                onClick={() => handleSelectHistory(item)}
                className="group p-3.5 rounded-2xl border border-border bg-surface-subtle hover:border-emerald-500/60 hover:bg-surface transition-all cursor-pointer space-y-2 shadow-2xs"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                    {item.source_language?.toUpperCase() || 'EN'} → {item.target_language?.toUpperCase() || 'VI'}
                  </span>
                  <span className="text-text-tertiary">
                    {formatDate(item.created_at, true)}
                  </span>
                </div>

                <p className="text-xs text-text-primary font-semibold line-clamp-2">
                  {item.source_text}
                </p>
                <p className="text-xs text-text-secondary line-clamp-2 italic">
                  {item.translated_text}
                </p>

                <div className="pt-1 flex items-center justify-end text-[11px] font-bold text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Dùng lại →</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Brain size={18} />
          </div>
          <h4 className="text-xs font-bold text-text-primary">Bám sát ngữ cảnh thực tế</h4>
          <p className="text-[11px] text-text-secondary leading-relaxed">
            Không dịch theo từng từ riêng lẻ, mô hình AI nắm bắt toàn vẹn ngữ cảnh giao tiếp và thành ngữ chuyên ngành.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <BookOpen size={18} />
          </div>
          <h4 className="text-xs font-bold text-text-primary">Học tập đa chiều qua bản dịch</h4>
          <p className="text-[11px] text-text-secondary leading-relaxed">
            Mỗi câu dịch được tự động bóc tách từ vựng TOEIC/IELTS quan trọng và lưu ý điểm ngữ pháp bổ ích cho học viên.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Layers size={18} />
          </div>
          <h4 className="text-xs font-bold text-text-primary">Bộ nhớ dịch thuật thông minh</h4>
          <p className="text-[11px] text-text-secondary leading-relaxed">
            Lưu vết và tối ưu các cụm từ tương đương giúp tốc độ phản hồi tức thì và nâng cao độ chuẩn xác qua từng phiên dịch.
          </p>
        </div>
      </div>
    </div>
  )
}

function LanguagesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m5 8 6 6" />
      <path d="m4 14 6-6 2-3" />
      <path d="M2 5h12" />
      <path d="M7 2h1" />
      <path d="m22 22-5-10-5 10" />
      <path d="M14 18h6" />
    </svg>
  )
}
