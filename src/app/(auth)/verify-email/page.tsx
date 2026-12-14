// Trang giao diện người dùng cho tuyến kích hoạt email tài khoản.
'use client'

import { Suspense, useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from '@/lib/navigation'
import { motion } from 'motion/react'
import { Mail, CheckCircle2, AlertCircle, RefreshCw, ArrowRight, ShieldCheck } from 'lucide-react'
import { authService } from '@/features/auth/services/auth.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

type VerifyState = 'VERIFYING' | 'OTP_ENTRY' | 'SUCCESS'

const inFlightVerifications = new Set<string>()
const completedVerifications = new Set<string>()

function VerifyEmailContent() {
  useUiLanguage()
  const { t } = useTranslation()
  const searchParams = useSearchParams()
  const rawToken = searchParams?.get('token') || ''
  const rawEmail = searchParams?.get('email') || ''

  const [email, setEmail] = useState<string>(() => {
    if (rawEmail) return rawEmail
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('email') || ''
    }
    return ''
  })
  const [token, setToken] = useState<string>(() => {
    if (rawToken) return rawToken
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('token') || ''
    }
    return ''
  })

  const [state, setState] = useState<VerifyState>(() => {
    const hasInitialToken = !!(rawToken || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('token')))
    const hasInitialEmail = !!(rawEmail || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('email')))
    return hasInitialToken && hasInitialEmail ? 'VERIFYING' : 'OTP_ENTRY'
  })

  const [errorMessage, setErrorMessage] = useState<string>('')
  const [successInfoMessage, setSuccessInfoMessage] = useState<string>('')
  const [countdown, setCountdown] = useState<number>(2)
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', ''])
  const [resendCooldown, setResendCooldown] = useState<number>(0)
  const [isSubmittingOtp, setIsSubmittingOtp] = useState<boolean>(false)

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([])
  const setUser = useAuthStore((s) => s.setUser)

  useEffect(() => {
    if (rawEmail && rawEmail !== email) setEmail(rawEmail)
    if (rawToken && rawToken !== token) setToken(rawToken)
  }, [rawEmail, rawToken, email, token])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  useEffect(() => {
    if (state !== 'VERIFYING') return
    const timeout = setTimeout(() => {
      setState('OTP_ENTRY')
      setErrorMessage(tUi('Thời gian kích hoạt tự động quá lâu. Vui lòng nhập mã OTP 6 số từ email để kích hoạt.'))
    }, 5000)
    return () => clearTimeout(timeout)
  }, [state])

  useEffect(() => {
    if (state === 'SUCCESS') return

    const currentToken = token.trim()
    const currentEmail = email.trim()

    if (!currentToken || !currentEmail) {
      if (state === 'VERIFYING') {
        setState('OTP_ENTRY')
      }
      return
    }

    const verifyKey = `${currentEmail.toLowerCase()}:${currentToken}`
    if (completedVerifications.has(verifyKey) || inFlightVerifications.has(verifyKey)) {
      return
    }

    inFlightVerifications.add(verifyKey)

    authService
      .verifyEmailToken({
        email: currentEmail,
        token: currentToken,
      })
      .then((res) => {
        completedVerifications.add(verifyKey)
        inFlightVerifications.delete(verifyKey)

        if (res && res.user) {
          setUser(res.user)
          useAuthStore.setState({ user: res.user, isAuthenticated: true, isLoading: false })
          try {
            const channel = new BroadcastChannel('lingo_auth_channel')
            channel.postMessage({ type: 'EMAIL_VERIFIED_SUCCESS', user: res.user })
            channel.close()
          } catch {}
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('lingo_streak_pending_login', 'true')
            window.dispatchEvent(
              new CustomEvent('lingosphere:login_success', { detail: { timestamp: Date.now() } })
            )
            window.location.replace('/home')
            return
          }
        }

        setState('SUCCESS')
      })
      .catch((err: unknown) => {
        completedVerifications.add(verifyKey)
        inFlightVerifications.delete(verifyKey)
        const msg = err instanceof Error ? err.message : t('auth.verifyEmailExpiredToken')
        setErrorMessage(msg)
        setState('OTP_ENTRY')
      })
  }, [token, email, state, setUser, t])

  useEffect(() => {
    if (state !== 'SUCCESS') return

    if (countdown <= 0) {
      if (typeof window !== 'undefined') {
        window.location.replace('/home')
      }
      return
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [state, countdown])

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    const newDigits = [...otpDigits]
    newDigits[index] = value.slice(-1)
    setOtpDigits(newDigits)

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus()
    }
  }

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').trim()
    if (/^\d{6}$/.test(pasted)) {
      setOtpDigits(pasted.split(''))
      otpInputRefs.current[5]?.focus()
    }
  }

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || !email.trim() || isSubmittingOtp) return
    try {
      setErrorMessage('')
      setSuccessInfoMessage('')
      await authService.resendVerificationOtp({ email: email.trim() })
      setSuccessInfoMessage(t('auth.verifyOtpDesc', { email: email.trim() }))
      setResendCooldown(60)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể gửi lại mã OTP. Vui lòng thử lại sau.')
      setErrorMessage(msg)
    }
  }

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const fullOtp = otpDigits.join('')
    if (!email.trim()) {
      setErrorMessage(tUi('Vui lòng nhập địa chỉ email của bạn'))
      return
    }
    if (fullOtp.length < 6) {
      setErrorMessage(tUi('Vui lòng nhập đủ 6 chữ số mã OTP'))
      return
    }

    setIsSubmittingOtp(true)
    setErrorMessage('')
    setSuccessInfoMessage('')

    try {
      const res = await authService.verifyEmailOtp({
        email: email.trim(),
        otp: fullOtp,
      })

      if (res && res.user) {
        setUser(res.user)
        useAuthStore.setState({ user: res.user, isAuthenticated: true, isLoading: false })
        try {
          const channel = new BroadcastChannel('lingo_auth_channel')
          channel.postMessage({ type: 'EMAIL_VERIFIED_SUCCESS', user: res.user })
          channel.close()
        } catch {}
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('lingo_streak_pending_login', 'true')
          window.dispatchEvent(
            new CustomEvent('lingosphere:login_success', { detail: { timestamp: Date.now() } })
          )
          window.location.replace('/home')
          return
        }
      }

      setState('SUCCESS')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Mã xác thực OTP không chính xác hoặc đã hết hạn')
      setErrorMessage(msg)
    } finally {
      setIsSubmittingOtp(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden font-sans text-slate-100">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/15 rounded-full blur-[140px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 shadow-2xl backdrop-blur-2xl z-10 space-y-6"
      >
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-tr from-primary/90 to-primary p-1.5 shadow-lg shadow-primary/25">
            <Image
              src="/assets/lingosphere-logo.png"
              alt="LingoSphere logo"
              width={32}
              height={32}
              priority
              className="h-full w-full rounded-xl object-contain"
            />
          </div>
          <span className="text-2xl font-black text-white tracking-tight">
            Lingo<span className="text-indigo-400">Sphere</span>
          </span>
        </div>

        {state === 'VERIFYING' && (
          <div className="py-8 space-y-5 text-center">
            <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20 animate-ping" />
              <div className="w-12 h-12 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white tracking-tight">
                {t('auth.verifyEmailVerifyingTitle')}
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                {t('auth.verifyEmailVerifyingDesc', { email: email || 'tài khoản' })}
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setState('OTP_ENTRY')}
                className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline font-semibold cursor-pointer transition-colors"
              >
                {tUi('Nhập mã OTP thay thế →')}
              </button>
            </div>
          </div>
        )}

        {state === 'SUCCESS' && (
          <div className="py-4 space-y-5 text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <CheckCircle2 size={36} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-white tracking-tight">
                {t('auth.verifyEmailSuccessTitle')}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed px-2">
                {t('auth.verifyEmailSuccessDesc')}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 font-medium">
              {t('auth.verifyEmailRedirectCountdown', { seconds: countdown })}
            </div>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.replace('/home')
                }
              }}
              className="w-full flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-500/25 cursor-pointer transition-all active:scale-[0.99]"
            >
              <span>{t('auth.verifyEmailStartLearning')}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {state === 'OTP_ENTRY' && (
          <form onSubmit={handleVerifyOtpSubmit} className="space-y-5">
            <div className="text-center space-y-1">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-sm mb-2">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                {t('auth.verifyOtpTitle')}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed px-2">
                {tUi('Nhập mã OTP 6 chữ số đã được gửi tới email của bạn để kích hoạt tài khoản')}
              </p>
            </div>

            {errorMessage && (
              <div className="rounded-xl bg-red-950/40 border border-red-900/50 p-3 text-xs text-red-300 flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-400" />
                <span className="font-medium leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {successInfoMessage && (
              <div className="rounded-xl bg-indigo-950/40 border border-indigo-900/50 p-3 text-xs text-indigo-300 flex items-start gap-2.5">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-indigo-400" />
                <span className="font-medium leading-relaxed">{successInfoMessage}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {t('auth.email')} <span className="text-red-400">*</span>
              </label>
              <div className="relative flex items-center">
                <Mail className="absolute left-3.5 h-4 w-4 text-slate-500 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-800 bg-slate-950/70 text-white text-sm placeholder:text-slate-500 focus:bg-slate-950 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-center text-xs font-semibold text-slate-300">
                {t('auth.otpCode')} <span className="text-red-400">*</span>
              </label>
              <div className="flex justify-center gap-2">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    className="h-12 w-11 sm:h-13 sm:w-12 rounded-xl border border-slate-800 bg-slate-950/70 text-center text-xl font-extrabold text-white shadow-sm focus:border-indigo-500 focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
              <span>{t('auth.didNotReceiveOtp')}</span>
              <button
                type="button"
                disabled={resendCooldown > 0 || isSubmittingOtp || !email.trim()}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1 font-semibold text-indigo-400 hover:text-indigo-300 hover:underline disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                {resendCooldown > 0 ? (
                  t('auth.resendOtpCountdown', { seconds: resendCooldown })
                ) : (
                  <>
                    <RefreshCw size={12} />
                    <span>{t('auth.resendOtp')}</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmittingOtp || otpDigits.join('').length < 6}
              className="w-full flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-500/25 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.99]"
            >
              {isSubmittingOtp ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>{tUi('Đang kích hoạt...')}</span>
                </>
              ) : (
                <>
                  <span>{tUi('Kích Hoạt Bằng Mã OTP')}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.replace('/')
                  }
                }}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                ← {t('nav.home')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.replace('/login')
                  }
                }}
                className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors cursor-pointer"
              >
                {t('auth.backToLogin')} →
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  )
}

function VerifyEmailFallback() {
  const { t } = useTranslation()
  return (
    <div className="flex h-screen items-center justify-center bg-slate-950 text-slate-400 text-sm">
      {t('auth.verifyEmailLoadingFallback')}
    </div>
  )
}

export default function VerifyEmailAppPage() {
  return (
    <Suspense fallback={<VerifyEmailFallback />}>
      <VerifyEmailContent />
    </Suspense>
  )
}
