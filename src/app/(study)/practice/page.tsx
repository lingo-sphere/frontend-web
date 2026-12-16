/**
 * @file page.tsx
 * @description Trang giao diện người dùng (Next.js App Router) cho tuyến (study)/practice
 */

'use client'

import { Suspense, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@/lib/navigation'
import { Card, CardContent } from '@/components/card'
import { Icon } from '@/components/icon.map'
import { useApp } from '@/contexts/app.context'
import { PRACTICE_CATEGORIES } from '@/features/practice/config/practice.config'
import { PracticeDailyLimitPill } from '@/features/practice/components/practice.daily.limit.notice'
import { useAllPracticeDailyLimits, type PracticeSkill } from '@/features/practice/hooks/use.practice.daily.limit'

const HUB_SKILL_MAP: Partial<Record<string, PracticeSkill>> = {
  ipa: 'IPA',
  grammar: 'GRAMMAR',
  listening: 'LISTENING',
  reading: 'READING',
  speaking: 'SPEAKING',
  writing: 'WRITING',
}

const DOMAIN_ROUTES: Record<string, string> = {
  grammar: '/grammar',
  reading: '/reading',
  listening: '/listening',
  speaking: '/speaking',
  writing: '/writing',
  pronunciation: '/ipa',
  ipa: '/ipa',
  vocabulary: '/vocabulary/learn/wrong-words',
}

function PracticeHubContent() {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const navigate = useNavigate()
  const searchParams = useSearchParams()
  const { showAction } = useApp()
  const dailyLimits = useAllPracticeDailyLimits()

  const domainParam = (searchParams?.get('domain') || '').trim().toLowerCase()
  const topicParam = (searchParams?.get('topic') || '').trim()
  const dateParam = (searchParams?.get('date') || '').trim()

  useEffect(() => {
    const target = DOMAIN_ROUTES[domainParam]
    if (!target) return
    const nextUrl =
      topicParam && !target.startsWith('/vocabulary') && target !== '/ipa'
        ? `${target}?topic_name=${encodeURIComponent(topicParam)}`
        : target
    navigate(nextUrl)
  }, [domainParam, topicParam, navigate])

  const handleItemClick = (itemId: string, label: string) => {
    switch (itemId) {
      case 'ipa':
        navigate('/ipa')
        break
      case 'grammar':
        navigate('/grammar')
        break
      case 'listening':
        navigate('/listening')
        break
      case 'speaking':
        navigate('/speaking')
        break
      case 'writing':
        navigate('/writing')
        break
      case 'toeic':
        navigate('/toeic')
        break
      case 'mistakes':
        navigate(topicParam ? `/practice/mistakes?topic=${encodeURIComponent(topicParam)}` : '/practice/mistakes')
        break
      default:
        showAction(`${isVietnamese ? 'Đã mở' : 'Opened'} ${label}`)
    }
  }

  return (
    <>
      <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
            {isVietnamese ? 'Luyện tập' : 'Practice'}
          </h1>
          {(dateParam || topicParam) && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs">
              <span className="font-semibold text-text-primary">
                {topicParam
                  ? `${isVietnamese ? 'Mục tiêu ôn' : 'Focus'}: ${topicParam}`
                  : `${isVietnamese ? 'Mục tiêu luyện tập ngày' : 'Daily practice'}: ${dateParam}`}
              </span>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    topicParam
                      ? `/practice/mistakes?topic=${encodeURIComponent(topicParam)}`
                      : '/practice/mistakes'
                  )
                }
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                {isVietnamese ? 'Mở sổ tay lỗi sai →' : 'Open Mistake Vault →'}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-8">
          {PRACTICE_CATEGORIES.map((category) => (
            <section key={category.title}>
              <h3 className="mb-4 text-[14px] font-semibold uppercase tracking-wide text-text-tertiary">
                {isVietnamese && category.titleVi ? category.titleVi : category.title}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {category.items.map((item) => (
                  <Card
                    key={item.id}
                    className="dashboard-card cursor-pointer transition-all hover:-translate-y-0.5 hover:bg-surface-hover"
                    onClick={() => handleItemClick(item.id, isVietnamese && item.labelVi ? item.labelVi : item.label)}
                  >
                    <CardContent className="flex items-center gap-4 p-4">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.bgColor}`}
                      >
                        <Icon className={item.color} name={item.icon} size={24} />
                      </div>
                      <div>
                        <h4 className="text-[15px] font-semibold text-text-primary">
                          {isVietnamese && item.labelVi ? item.labelVi : item.label}
                        </h4>
                        <p className="text-[12px] text-text-secondary">
                          {isVietnamese && item.descriptionVi ? item.descriptionVi : item.description}
                        </p>
                        {HUB_SKILL_MAP[item.id] ? (
                          <PracticeDailyLimitPill
                            counter={dailyLimits[HUB_SKILL_MAP[item.id]!]}
                            isVietnamese={isVietnamese}
                          />
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </>
  )
}

export default function PracticeHubAppPage() {
  return (
    <Suspense fallback={null}>
      <PracticeHubContent />
    </Suspense>
  )
}
