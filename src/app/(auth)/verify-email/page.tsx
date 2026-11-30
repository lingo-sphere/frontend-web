// Trang giao diện người dùng cho tuyến kích hoạt email tài khoản.
'use client'

import { Suspense, useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from '@/lib/navigation'
import { motion } from 'motion/react'
import { Icon } from '@/components/icon.map'
import { Button } from '@/components/button'
import { authService } from '@/features/auth/services/auth.service'
import { useAuthStore } from '@/features/auth/store/auth.store'

type VerifyState = 'VERIFYING' | 'SUCCESS' | 'ERROR'

function VerifyEmailContent() {
  const { t } = useTranslation()
  const searchParams = useSearchParams()
  const token = searchParams?.get('token')
  const email = searchParams?.get('email')

  const [state, setState] = useState<VerifyState>('VERIFYING')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [countdown, setCountdown] = useState<number>(3)
  const hasExecutedRef = useRef<boolean>(false)

  const setUser = useAuthStore((s) => s.setUser)

  useEffect(() => {
    if (hasExecutedRef.current) return
    if (!token || !email) {
      setState('ERROR')
      setErrorMessage(t('auth.verifyEmailInvalidLink'))
      return
    }

    hasExecutedRef.current = true

    const doVerify = async () => {
      try {
        const res = await authService.verifyEmailToken({ email, token })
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
            window.dispatchEvent(new CustomEvent('lingosphere:login_success', { detail: { timestamp: Date.now() } }))
          }
        }
        setState('SUCCESS')
      } catch (err: unknown) {
        setState('ERROR')
        const msg = err instanceof Error ? err.message : t('auth.verifyEmailExpiredToken')
        setErrorMessage(msg)
      }
    }

    doVerify()
  }, [token, email, setUser, t])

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

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4 relative overflow-hidden font-sans">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-accent/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-surface border border-surface-border p-8 shadow-2xl backdrop-blur-xl z-10 text-center space-y-6"
      >
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-primary-focus text-white font-black text-xl shadow-lg shadow-primary/30">
            L
          </div>
          <span className="text-2xl font-black text-text-primary tracking-tight">
            Lingo<span className="text-primary">Sphere</span>
          </span>
        </div>

        {state === 'VERIFYING' && (
          <div className="py-8 space-y-4">
            <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping" />
              <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-text-primary">{t('auth.verifyEmailVerifyingTitle')}</h3>
              <p className="text-xs text-text-secondary">
                {t('auth.verifyEmailVerifyingDesc', { email })}
              </p>
            </div>
          </div>
        )}

        {state === 'SUCCESS' && (
          <div className="py-4 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-success/15 text-success flex items-center justify-center shadow-lg shadow-success/20">
              <Icon name="check-circle" size={36} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-text-primary">{t('auth.verifyEmailSuccessTitle')}</h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                {t('auth.verifyEmailSuccessDesc')}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-surface-border text-xs text-text-secondary">
              {t('auth.verifyEmailRedirectCountdown', { seconds: countdown })}
            </div>

            <Button
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.replace('/home')
                }
              }}
              className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 rounded-xl shadow-lg shadow-primary/25 cursor-pointer"
            >
              {t('auth.verifyEmailStartLearning')}
            </Button>
          </div>
        )}

        {state === 'ERROR' && (
          <div className="py-4 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-error/15 text-error flex items-center justify-center shadow-lg shadow-error/20">
              <Icon name="alert-circle" size={36} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-text-primary">{t('auth.verifyEmailErrorTitle')}</h3>
              <p className="text-xs text-error font-medium leading-relaxed bg-error/10 border border-error/20 p-3 rounded-xl">
                {errorMessage}
              </p>
            </div>

            <p className="text-xs text-text-tertiary">
              {t('auth.verifyEmailErrorHelp')}
            </p>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.replace('/')
                  }
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {t('nav.home')}
              </Button>
              <Button
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.replace('/login')
                  }
                }}
                className="flex-1 bg-primary hover:bg-primary/90 text-white py-2.5 rounded-xl text-xs font-semibold shadow-md cursor-pointer"
              >
                {t('auth.login')}
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}

function VerifyEmailFallback() {
  const { t } = useTranslation()
  return <div className="flex h-screen items-center justify-center">{t('auth.verifyEmailLoadingFallback')}</div>
}

export default function VerifyEmailAppPage() {
  return (
    <Suspense fallback={<VerifyEmailFallback />}>
      <VerifyEmailContent />
    </Suspense>
  )
}
