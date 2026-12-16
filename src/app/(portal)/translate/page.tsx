// Trang ứng dụng dịch thuật AI ngữ cảnh thông minh và phân tích từ vựng, ngữ pháp.
'use client'

import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Award, Zap } from 'lucide-react'
import { Button } from '@/components/button'
import {
  aiService,
  type AiTranslationHistoryItem,
  type TranslationResponse,
  type UserAiQuotaSummary,
} from '@/features/ai-learning/services/ai.service'
import {
  useAiQuotaQuery,
  useAiTranslationsQuery,
} from '@/features/ai-learning/hooks/use.ai.query'
import { aiKeys } from '@/features/ai-learning/keys/ai.keys'
import {
  TranslateWorkbench,
  type TranslateSamplePrompt,
} from '@/features/ai-learning/components/translate.workbench'
import { TranslateInsightsPanel } from '@/features/ai-learning/components/translate.insights.panel'
import { TranslateHistorySection } from '@/features/ai-learning/components/translate.history.section'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { useLanguage } from '@/hooks/use.language'

export default function AiTranslationAppPage() {
  const { isVietnamese: isVi } = useLanguage()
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
  const [showHistory, setShowHistory] = useState<boolean>(true)

  const isPremiumUser = Boolean(user?.is_premium || quota?.is_premium)
  const transRemaining = quota
    ? isPremiumUser
      ? 999999
      : quota.translation.remaining
    : 5
  const isOutOfQuota = !isPremiumUser && transRemaining <= 0

  const wordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0
  const charCount = sourceText.length

  const handleTranslate = async (event?: FormEvent) => {
    if (event) event.preventDefault()
    if (!sourceText.trim() || isLoading) return

    if (isOutOfQuota) {
      setErrorBanner(
        isVi
          ? `Bạn đã sử dụng hết ${quota?.translation.limit ?? 5} lượt dịch thuật miễn phí hôm nay. Lượt được làm mới lúc 0 giờ Việt Nam hoặc bạn có thể nâng cấp Premium để dịch thuật không giới hạn!`
          : `You have used all ${quota?.translation.limit ?? 5} free translations today. Quota resets at midnight (Vietnam time), or upgrade to Premium for unlimited translations!`,
      )
      return
    }

    if (!isPremiumUser && sourceText.length > 3500) {
      setErrorBanner(
        isVi
          ? 'Văn bản vượt quá giới hạn 1.000 tokens (~3.500 ký tự) của gói Miễn phí. Vui lòng rút gọn nội dung hoặc nâng cấp VIP.'
          : 'Text exceeds the Free plan limit of 1,000 tokens (~3,500 characters). Please shorten your text or upgrade to VIP.',
      )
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
        void queryClient.invalidateQueries({ queryKey: aiKeys.translations() })
        if (res.quota) {
          queryClient.setQueryData(
            aiKeys.quota(),
            (prev: UserAiQuotaSummary | undefined) =>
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
                : prev,
          )
        } else {
          void queryClient.invalidateQueries({ queryKey: aiKeys.quota() })
        }
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err || '')
      if (
        errMsg.includes('hết') ||
        errMsg.includes('Premium') ||
        errMsg.includes('hạn ngạch') ||
        errMsg.includes('1.000 tokens')
      ) {
        setErrorBanner(errMsg)
      } else {
        setErrorBanner(
          isVi
            ? 'Dịch vụ AI đang bận hoặc xảy ra lỗi kết nối. Vui lòng thử lại sau.'
            : 'AI service is busy or a connection error occurred. Please try again later.',
        )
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
    void navigator.clipboard.writeText(text)
    setHasCopied(true)
    toast.success(
      isVi
        ? 'Đã sao chép bản dịch vào clipboard'
        : 'Translation copied to clipboard',
    )
    setTimeout(() => setHasCopied(false), 2000)
  }

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        setSourceText(text)
        toast.success(
          isVi
            ? 'Đã dán nội dung từ clipboard'
            : 'Pasted content from clipboard',
        )
      }
    } catch {
      toast.error(
        isVi
          ? 'Không thể truy cập clipboard của trình duyệt'
          : 'Unable to access browser clipboard',
      )
    }
  }

  const handleSpeak = (
    text: string,
    lang: 'en' | 'vi',
    type: 'source' | 'target',
  ) => {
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

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      void handleTranslate()
    }
  }

  const handleSelectSample = (sample: TranslateSamplePrompt) => {
    setSourceText(sample.text)
    setRequestedTone(sample.tone)
    setSourceLang('en')
    setTargetLang('vi')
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
    toast.success(
      isVi
        ? 'Đã tải lại bản dịch từ lịch sử'
        : 'Translation loaded from history',
    )
  }

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
          {isVi ? 'Dịch thuật ngữ cảnh AI' : 'AI Contextual Translation'}
        </h1>

        <div className="flex shrink-0 items-center gap-2.5">
          {isPremiumUser ? (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50/70 px-3.5 py-2 text-xs font-extrabold text-amber-800 shadow-2xs dark:border-amber-700/60 dark:from-amber-950/50 dark:to-orange-950/40 dark:text-amber-300">
              <Award size={15} className="text-amber-500" />
              <span>
                {isVi
                  ? 'Thành viên VIP · Không giới hạn'
                  : 'VIP Member · Unlimited'}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2.5 rounded-2xl border border-border/85 bg-card px-3.5 py-2 text-xs shadow-2xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-text-primary tabular-nums">
                <Zap
                  size={14}
                  className={
                    transRemaining > 1 ? 'text-indigo-600' : 'text-rose-500'
                  }
                />
                <span>
                  {isVi
                    ? `Còn ${Math.max(0, transRemaining)}/${quota?.translation.limit ?? 5} lượt hôm nay`
                    : `${Math.max(0, transRemaining)}/${quota?.translation.limit ?? 5} left today`}
                </span>
              </span>
              <Link
                href="/settings"
                className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 transition hover:bg-amber-500/25 dark:text-amber-300"
              >
                {isVi ? 'Nâng cấp' : 'Upgrade'}
              </Link>
            </div>
          )}
        </div>
      </header>

      {errorBanner && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/85 p-3.5 text-xs text-amber-900 shadow-xs animate-in fade-in dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle size={16} className="shrink-0 text-amber-600" />
            <span className="font-semibold leading-relaxed">{errorBanner}</span>
          </div>
          <Link href="/settings" className="shrink-0">
            <Button
              size="sm"
              className="h-8 rounded-xl bg-amber-500 px-3.5 text-xs font-extrabold text-white hover:bg-amber-600 cursor-pointer"
            >
              {isVi ? 'Nâng cấp VIP ngay' : 'Upgrade to VIP'}
            </Button>
          </Link>
        </div>
      )}

      <TranslateWorkbench
        sourceText={sourceText}
        sourceLang={sourceLang}
        targetLang={targetLang}
        requestedTone={requestedTone}
        isLoading={isLoading}
        isPremiumUser={isPremiumUser}
        isOutOfQuota={isOutOfQuota}
        wordCount={wordCount}
        charCount={charCount}
        result={result}
        hasCopied={hasCopied}
        isSpeakingSource={isSpeakingSource}
        isSpeakingTarget={isSpeakingTarget}
        onChangeSourceText={setSourceText}
        onSwapLanguages={handleSwapLanguages}
        onSelectTone={setRequestedTone}
        onSelectSample={handleSelectSample}
        onPaste={() => void handlePaste()}
        onClear={() => setSourceText('')}
        onSpeak={handleSpeak}
        onCopy={handleCopy}
        onKeyDown={handleKeyDown}
        onTranslate={() => void handleTranslate()}
      />

      {result && (
        <TranslateInsightsPanel
          result={result}
          onSpeakWord={(word) => handleSpeak(word, 'en', 'source')}
        />
      )}

      <TranslateHistorySection
        items={translationHistory}
        isOpen={showHistory}
        onToggleOpen={() => setShowHistory((prev) => !prev)}
        onSelect={handleSelectHistory}
      />
    </main>
  )
}
