// Hook quản lý dữ liệu thẻ từ vựng công khai và cá nhân bằng TanStack Query.
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from '@/lib/navigation'
import { useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useApp } from '@/contexts/app.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  usePublicDecksQuery,
  useMyVocabularyEnrollmentsQuery,
  useTopicsQuery,
  useFreeDeckLimitsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import type { Deck, BackendTopic } from '@/features/vocabulary/schemas/vocabulary.schema'
import {
  extractDeckQuotaError,
  FREE_MAX_OWNED_DECKS,
  FREE_MAX_SAVED_DECKS,
  isDeckOwnedByUser,
  isVocabularyVipUser,
} from '@/features/vocabulary/utils/deck.filter.utils'

export const TARGET_BANDS = [
  { value: 'all', label: 'Tất cả Band', labelEn: 'All Bands' },
  { value: '350-500', label: 'Band 350 - 500', labelEn: 'Band 350 - 500' },
  { value: '500-650', label: 'Band 500 - 650', labelEn: 'Band 500 - 650' },
  { value: '650-800', label: 'Band 650 - 800', labelEn: 'Band 650 - 800' },
  { value: '800-990', label: 'Band 800 - 990', labelEn: 'Band 800 - 990' },
]

export function useVocabularyPage() {
  const navigate = useNavigate()
  const searchParams = useSearchParams()
  const { showAction } = useApp()
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const { user: currentUser } = useAuthStore()

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer) }, [])
  const [activeTag, setActiveTag] = useState('all')
  const [activeBand, setActiveBand] = useState('all')
  const [activeTopics, setActiveTopics] = useState<string[]>([])

  const toggleTopic = (topicId: string) => {
    setActiveTopics((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    )
  }

  const { data: serverSettings, isError: settingsError } = useQuery({
    queryKey: ['vocabulary', 'settings', currentUser?.user_id],
    enabled: Boolean(currentUser?.user_id),
    queryFn: () => vocabularyService.getLearningSettings(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const { data: serverDailyProgress, isError: dailyError } = useQuery({
    queryKey: ['vocabulary', 'daily-progress', currentUser?.user_id],
    enabled: Boolean(currentUser?.user_id),
    queryFn: () => vocabularyService.getDailyProgress(),
    staleTime: 20 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const [dailyGoal, setDailyGoal] = useState(20)
  useEffect(() => { setDailyGoal(20) }, [currentUser?.user_id])

  useEffect(() => {
    const remoteGoal = serverSettings?.daily_new_cards_limit ?? serverSettings?.daily_goal
    if (typeof remoteGoal === 'number' && remoteGoal >= 5 && remoteGoal <= 20) {
      setDailyGoal(remoteGoal)
    }
  }, [serverSettings])

  const handleUpdateDailyGoal = async (val: number) => {
    const safeVal = Math.min(Math.max(val, 5), 20)
    try {
      await vocabularyService.updateLearningSettings({ daily_goal: safeVal });
      setDailyGoal(safeVal);
      await queryClient.invalidateQueries({ queryKey: ['vocabulary', 'settings', currentUser?.user_id] });
      await queryClient.invalidateQueries({ queryKey: ['vocabulary', 'daily-progress', currentUser?.user_id] });
      showAction(isVietnamese ? `Đã lưu mục tiêu ${safeVal} từ/ngày` : `Saved daily goal: ${safeVal}`);
    } catch { showAction(isVietnamese ? 'Không lưu được mục tiêu. Thiết lập cũ vẫn được giữ.' : 'Goal was not saved. Previous setting is retained.'); }

  }

  useEffect(() => {
    const paramBand = searchParams.get('band')
    const paramTopic = searchParams.get('topic')
    const paramPart = searchParams.get('part')
    if (paramBand) setActiveBand(paramBand)
    if (paramTopic && paramTopic !== 'all') {
      const parsedTopics = paramTopic
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
      setActiveTopics(parsedTopics)
    }
    if (paramPart) setActiveTag(paramPart)
  }, [searchParams])

  const { data: publicDecks = [], isLoading: isPublicLoading, isError: publicError } = usePublicDecksQuery()
  const { data: myEnrollments = [], isLoading: isMyLoading, isError: enrollmentsError } = useMyVocabularyEnrollmentsQuery()
  const { data: topics = [] } = useTopicsQuery()
  const isLoading = isPublicLoading && publicDecks.length === 0

  const myDecks = useMemo(() => {
    const list = [...myEnrollments]
    const existingIds = new Set(
      list.map((d: Deck) => String(d._id || d.id || (d as any).deck_id?._id || (d as any).deck_id))
    )

    const currentUserId = (currentUser as any)?.user_id || (currentUser as any)?.id

    if (currentUserId && Array.isArray(publicDecks)) {
      for (const d of publicDecks) {
        const dCreatorId = (d as any).creator_id || (d as any).user_id
        const deckId = String(d._id || d.id || '')
        if (dCreatorId === currentUserId && deckId && !existingIds.has(deckId)) {
          list.unshift(d)
          existingIds.add(deckId)
        }
      }
    }

    return list
  }, [myEnrollments, publicDecks, currentUser])

  const topicMap = useMemo(() => {
    const map = new Map<string, BackendTopic>()
    for (const t of topics) {
      if (t._id) map.set(String(t._id), t)
      if (t.slug) map.set(t.slug, t)
    }
    return map
  }, [topics])

  const availableTopics = useMemo(() => {
    const usedTopicIds = new Set<string>()
    for (const d of publicDecks) {
      if (d.topic_id) usedTopicIds.add(String(d.topic_id))
    }
    return topics.filter((t) => usedTopicIds.has(String(t._id)))
  }, [publicDecks, topics])

  const { data: savedVocabData, isError: savedError } = useQuery({
    queryKey: ['vocabulary', 'saved', 'count', currentUser?.user_id],
    enabled: Boolean(currentUser?.user_id),
    queryFn: async () => {
      try {
        const res = await vocabularyService.getSavedVocabulary({ page: 1, limit: 1 })
        return res?.pagination?.total ?? 0
      } catch (error) { throw error }
    },
    staleTime: 15 * 1000,
    refetchOnMount: 'always',
  })
  const savedCount = typeof savedVocabData === 'number' ? savedVocabData : 0

  const { data: wrongWordsData, isError: wrongError } = useQuery({
    queryKey: ['vocabulary', 'wrong-words', 'summary', currentUser?.user_id],
    enabled: Boolean(currentUser?.user_id),
    queryFn: async () => {
      try {
        const res = await vocabularyService.getWrongWords({ status: 'ACTIVE', page: 1, limit: 1 })
        return {
          total: res?.pagination?.total ?? 0,
          quotaUsed: res?.pagination?.quota_used ?? 0,
          maxQuota: res?.pagination?.max_quota ?? 100,
        }
      } catch (error) { throw error }
    },
    staleTime: 30 * 1000,
  })
  const wrongWordsSummary = wrongWordsData || { total: 0, quotaUsed: 0, maxQuota: 100 }

  const { data: vocabProgressData, isError: progressError } = useQuery({
    queryKey: ['vocabulary', 'progress', 'my', currentUser?.user_id],
    enabled: Boolean(currentUser?.user_id),
    queryFn: async () => {
      try {
        const res = await vocabularyService.getMyVocabProgress()
        return Array.isArray(res) ? res : []
      } catch (error) { throw error }
    },
    staleTime: 60 * 1000,
  })

  const masteryStats = useMemo(() => {
    const list = Array.isArray(vocabProgressData) ? vocabProgressData : []
    let newLearnedCount = 0
    let learningCount = 0
    let dueCount = 0
    let masteredCount = 0
    let totalReviews = 0
    let totalCorrectReviews = 0
    let totalQuizAttempts = 0

    for (const item of list) {
      const it = item as Record<string, unknown>
      const status = String(it.status || '').toUpperCase()
      const revCount = Number(it.review_count || it.total_reviews || 0)
      const correctCount = Number(it.total_quiz_correct || 0)
      const rawDate = it.due_at || it.next_review_at
      const nextReviewAt = rawDate ? new Date(String(rawDate)).getTime() : 0

      totalReviews += revCount
      totalCorrectReviews += correctCount
      totalQuizAttempts += Number(it.total_quiz_attempts || 0)

      const isDue = nextReviewAt > 0 && nextReviewAt <= now

      if (isDue) {
        dueCount++
      }

      if (status === 'MASTERED') {
        masteredCount++
      } else if (status === 'NEW' || revCount === 0) {
        newLearnedCount++
      } else {
        learningCount++
      }
    }

    const totalWords = list.length
    const wordsReviewedToday = serverDailyProgress?.words_reviewed_today ?? 0
    const activeStudySeconds = Number((serverDailyProgress as any)?.study_time_seconds || 0)
    const actualTotalReviews = Math.max(totalReviews, wordsReviewedToday)

    let reviewAccuracy: number | null = null
    if (serverDailyProgress && serverDailyProgress.words_reviewed_today > 0) {
      reviewAccuracy = serverDailyProgress.accuracy_today
    } else if (totalQuizAttempts > 0) {
      reviewAccuracy = Math.round((totalCorrectReviews / totalQuizAttempts) * 100)
    }

    return {
      newLearnedCount,
      learningCount,
      dueCount,
      masteredCount,
      totalWords,
      totalLearned: learningCount + masteredCount,
      totalReviews: actualTotalReviews,
      reviewAccuracy,
      wordsReviewedToday,
      activeStudySeconds,
    }
  }, [vocabProgressData, savedCount, serverDailyProgress])

  const systemDecks = useMemo(() => {
    return publicDecks.filter((d: Deck) => d.creator_type !== 'USER')
  }, [publicDecks])

  const communityDecks = useMemo(() => {
    return publicDecks.filter((d: Deck) => d.creator_type === 'USER')
  }, [publicDecks])

  const filteredPacks = useMemo(() => {
    return systemDecks.filter((d: Deck) => {
      if (activeBand !== 'all') {
        const deckBand = d.settings?.target_band
        if (deckBand !== activeBand) return false
      }

      if (activeTopics.length > 0) {
        const deckTopicId = String(d.topic_id || '')
        if (!activeTopics.includes(deckTopicId)) return false
      }

      if (activeTag !== 'all') {
        const deckTags = d.tags || []
        const deckPart = d.settings?.exam_part
        const matchTag =
          deckTags.some((t: string) => t.toLowerCase() === activeTag.toLowerCase()) ||
          (d.category && d.category.toLowerCase() === activeTag.toLowerCase()) ||
          (deckPart && deckPart.toLowerCase() === activeTag.toLowerCase())

        if (!matchTag) return false
      }

      return true
    })
  }, [systemDecks, activeBand, activeTopics, activeTag])

  const totalCards = publicDecks.reduce(
    (sum: number, d: Deck) => sum + (d.card_count || 0),
    0
  )

  const queryClient = useQueryClient()

  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const currentUserId = currentUser?.user_id
  const { data: freeDeckLimits } = useFreeDeckLimitsQuery()
  const ownedDecksLimit = freeDeckLimits?.free_owned_decks_limit ?? FREE_MAX_OWNED_DECKS
  const savedDecksLimit = freeDeckLimits?.free_saved_decks_limit ?? FREE_MAX_SAVED_DECKS
  const isVipUser = isVocabularyVipUser(currentUser)
  const ownedDecksCount = useMemo(
    () => myDecks.filter((d: Deck) => isDeckOwnedByUser(d, currentUserId)).length,
    [myDecks, currentUserId],
  )
  const savedDecksCount = useMemo(
    () => Math.max(0, myDecks.length - ownedDecksCount),
    [myDecks.length, ownedDecksCount],
  )

  const enrolledDeckIdSet = useMemo(() => {
    return new Set(myDecks.map((d: Deck) => String(d._id || d.id || (d as any).deck_id?._id || (d as any).deck_id)))
  }, [myDecks])

  const handleDeckClick = (deck: Deck) => {
    const rawDeck = deck as any
    const deckId = deck._id || deck.id || rawDeck.deck_id?._id || rawDeck.deck_id
    if (!deckId) return

    const deckIdStr = String(deckId)
    const isOwned = isDeckOwnedByUser(deck, currentUserId)
    if (!enrolledDeckIdSet.has(deckIdStr) && !isOwned) {
      if (currentUserId && !isVipUser && savedDecksCount >= savedDecksLimit) {
        showAction(
          isVietnamese
            ? `Gói Miễn phí chỉ lưu/học song song tối đa ${savedDecksLimit} bộ thẻ có sẵn (Hệ thống & Cộng đồng). Gỡ bớt bộ đã học xong hoặc nâng cấp VIP để mở khóa không giới hạn!`
            : `Free plan allows up to ${savedDecksLimit} saved decks (System & Community). Remove a completed deck or upgrade to VIP!`
        )
        setUpgradeModalOpen(true)
        return
      }
      vocabularyService.enrollDeck(deckIdStr).then(() => {
        queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      }).catch((err) => {
        const quotaErr = extractDeckQuotaError(err)
        if (quotaErr) {
          showAction(
            quotaErr.message ||
              (isVietnamese
                ? `Gói Miễn phí chỉ lưu/học tối đa ${savedDecksLimit} bộ thẻ có sẵn.`
                : `Free plan allows up to ${savedDecksLimit} saved decks.`)
          )
          setUpgradeModalOpen(true)
        }
      })
    }

    navigate(`/vocabulary/learn/${deckId}`)
    showAction(
      isVietnamese
        ? `Bắt đầu học bộ thẻ "${deck.name || rawDeck.title || ''}"`
        : `Starting study session for "${deck.name || rawDeck.title || ''}"`
    )
  }

  const [pendingPrivacyDeck, setPendingPrivacyDeck] = useState<{
    deck: Deck
    saversCount: number
  } | null>(null)

  const [savingDeckId, setSavingDeckId] = useState<string | null>(null)

  const handleEnrollCommunityDeck = async (deck: Deck) => {
    const rawDeck = deck as any
    const deckId = deck._id || deck.id || rawDeck.deck_id?._id || rawDeck.deck_id
    if (!deckId) return

    try {
      setSavingDeckId(deckId)
      await vocabularyService.enrollDeck(deckId)
      await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      showAction(
        isVietnamese
          ? `🎉 Đã lưu bộ thẻ "${deck.name || rawDeck.title}" về Bộ thẻ của tôi!`
          : `🎉 Saved deck "${deck.name || rawDeck.title}" to My Decks!`
      )
    } catch (err) {
      const quotaErr = extractDeckQuotaError(err)
      if (quotaErr) {
        showAction(
          quotaErr.message ||
            (isVietnamese
              ? `Gói Miễn phí chỉ lưu/học tối đa ${savedDecksLimit} bộ thẻ có sẵn (Hệ thống & Cộng đồng). Hãy nâng cấp VIP!`
              : `Free plan allows up to ${savedDecksLimit} saved decks (System & Community). Upgrade to VIP!`)
        )
        setUpgradeModalOpen(true)
        return
      }
      console.error('Lỗi lưu bộ thẻ cộng đồng:', err)
      showAction(
        isVietnamese
          ? 'Không thể lưu bộ thẻ. Vui lòng thử lại!'
          : 'Failed to save deck. Try again!'
      )
    } finally {
      setSavingDeckId(null)
    }
  }

  const executeChangeVisibility = async (deck: Deck, targetVis: 'PUBLIC' | 'PRIVATE') => {
    const rawDeck = deck as any
    const deckId = deck._id || deck.id || rawDeck.deck_id?._id || rawDeck.deck_id
    if (!deckId) return

    try {
      await vocabularyService.updateDeck(deckId, { visibility: targetVis })
      await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })

      showAction(
        isVietnamese
          ? `Đã chuyển bộ thẻ "${deck.name || rawDeck.title}" sang chế độ ${targetVis === 'PUBLIC' ? 'Công khai (Public)' : 'Riêng tư (Private)'}`
          : `Updated deck "${deck.name || rawDeck.title}" visibility to ${targetVis}`
      )
    } catch (err) {
      console.error('Lỗi cập nhật quyền riêng tư:', err)
      showAction(
        isVietnamese
          ? 'Không thể cập nhật quyền riêng tư. Vui lòng thử lại!'
          : 'Failed to update visibility. Try again!'
      )
    }
  }

  const handleToggleVisibility = async (deck: Deck) => {
    const rawDeck = deck as any
    const deckId = deck._id || deck.id || rawDeck.deck_id?._id || rawDeck.deck_id
    if (!deckId) return
    if (deck.forked_from_deck_id) {
      showAction(
        isVietnamese
          ? 'Bộ thẻ tùy biến từ cộng đồng chỉ dùng riêng tư để bảo vệ quyền tác giả gốc.'
          : 'Decks customized from community decks stay private to protect the original author.',
      )
      return
    }

    const currentVis = (deck.visibility || 'PRIVATE').toUpperCase()

    if (currentVis === 'PUBLIC') {
      try {
        const res = await vocabularyService.getDeckSaversCount(deckId)
        const saversCount = res?.savers_count ?? 0
        if (saversCount > 0) {
          setPendingPrivacyDeck({ deck, saversCount })
          return
        }
      } catch (err) {
        console.error('Lỗi kiểm tra số người lưu:', err)
        showAction(isVietnamese ? 'Chưa kiểm tra được người đang học. Hãy thử đổi quyền sau.' : 'Unable to check learners. Please retry changing visibility.'); return
      }
    }

    await executeChangeVisibility(deck, currentVis === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC')
  }

  const confirmSwitchToPrivate = async () => {
    if (!pendingPrivacyDeck) return
    const targetDeck = pendingPrivacyDeck.deck
    setPendingPrivacyDeck(null)
    await executeChangeVisibility(targetDeck, 'PRIVATE')
  }

  const cancelSwitchToPrivate = () => {
    setPendingPrivacyDeck(null)
  }

  const handleCopyShareLink = async (deck: Deck) => {
    const rawDeck = deck as any
    const deckId = deck._id || deck.id || rawDeck.deck_id?._id || rawDeck.deck_id
    if (!deckId) return

    const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/vocabulary/learn/${deckId}`
    try { await navigator.clipboard.writeText(url) } catch { showAction(isVietnamese ? 'Không sao chép được liên kết. Hãy thử lại.' : 'Unable to copy link. Please retry.'); return }
    showAction(
      isVietnamese
        ? `Đã sao chép liên kết bộ thẻ "${deck.name || rawDeck.title}"! Bạn có thể gửi link cho mọi người để cùng học.`
        : `Copied share link for "${deck.name || rawDeck.title}" to clipboard!`
    )
  }

  return {
    publicDecks,
    systemDecks,
    communityDecks,
    myDecks,
    isLoading,
    dataError: settingsError || dailyError || publicError || enrollmentsError || savedError || wrongError || progressError,
    retryData: () => queryClient.refetchQueries({ queryKey: vocabularyKeys.all }),
    activeTag,
    setActiveTag,
    activeBand,
    setActiveBand,
    activeTopics,
    setActiveTopics,
    toggleTopic,
    targetBands: TARGET_BANDS,
    availableTopics,
    topicMap,
    filteredPacks,
    totalCards,
    handleDeckClick,
    handleToggleVisibility,
    handleCopyShareLink,
    currentUser,
    enrolledDeckIdSet,
    savingDeckId,
    handleEnrollCommunityDeck,
    pendingPrivacyDeck,
    confirmSwitchToPrivate,
    cancelSwitchToPrivate,
    savedCount,
    wrongWordsSummary,
    masteryStats,
    dailyGoal,
    setDailyGoal: handleUpdateDailyGoal,
    dailyProgress: serverDailyProgress,
    isVipUser,
    ownedDecksCount,
    savedDecksCount,
    ownedDecksLimit,
    savedDecksLimit,
    upgradeModalOpen,
    setUpgradeModalOpen,
  }
}
