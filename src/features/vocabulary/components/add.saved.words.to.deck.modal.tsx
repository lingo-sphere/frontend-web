'use client'

/**
 * @file add.saved.words.to.deck.modal.tsx
 * @description Modal thêm từ vựng từ Sổ tay vào Bộ thẻ có sẵn (≥ 1 từ, tự kiểm tra trùng & khóa bộ thẻ) hoặc tạo Bộ thẻ mới (5–100 từ)
 */

import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Layers3,
  Plus,
  Check,
  AlertCircle,
  Sparkles,
  Loader2,
  Trash2,
  Lock,
  Globe,
  Share2,
  Copy,
  CheckCircle2,
  ExternalLink,
  GitFork,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Modal } from '@/components/modal'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { useNavigate } from '@/lib/navigation'
import { useApp } from '@/contexts/app.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { UpgradeModal } from '@/features/upgrade/components/upgrade.modal'
import { useFreeDeckLimitsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import type { SpeakingVocabularySource } from '@/features/vocabulary/types/vocabulary-source'
import {
  extractDeckQuotaError,
  FREE_MAX_OWNED_DECKS,
  isDeckOwnedByUser,
  isVocabularyVipUser,
} from '@/features/vocabulary/utils/deck.filter.utils'

export const MIN_DECK_WORDS = 5
export const MAX_DECK_WORDS = 100

export interface SavedWordItem {
  speaking_sources?: SpeakingVocabularySource[]
  saved_id: string
  lexical_item_id: string
  word: string
  ipa?: string
  meaning_index: number
  meaning: string
  examples?: Array<{ en: string; vi?: string }>
}

interface CheckedDeckInfo {
  deck_id: string
  name: string
  name_vi?: string
  creator_type: 'USER' | 'SYSTEM'
  is_owner: boolean
  requires_fork: boolean
  card_count: number
  max_cards: number
  remaining_slots: number
  existing_count: number
  new_count: number
  existing_keys: string[]
  locked: boolean
  lock_reason: 'ALL_DUPLICATE' | 'DECK_FULL' | 'DECK_OVERFLOW' | 'FREE_FORK_LIMIT' | null
}

interface AddSavedWordsToDeckModalProps {
  isOpen: boolean
  onClose: () => void
  selectedWords: SavedWordItem[]
  existingDecks: Deck[]
  userId?: string
  onSuccess: (removedWordIds: string[]) => void
}

export function AddSavedWordsToDeckModal({
  isOpen,
  onClose,
  selectedWords,
  existingDecks,
  userId,
  onSuccess,
}: AddSavedWordsToDeckModalProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const { showAction } = useApp()
  const navigate = useNavigate()

  const queryClient = useQueryClient()
  const selectedCount = selectedWords.length
  const hasAnyExistingDeck = existingDecks.length > 0
  const [mode, setMode] = useState<'create' | 'existing'>(
    selectedCount < MIN_DECK_WORDS && hasAnyExistingDeck ? 'existing' : 'create',
  )
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([])
  const [checkNonce, setCheckNonce] = useState(0)
  const [deckName, setDeckName] = useState('')
  const [deckDescription, setDeckDescription] = useState('')
  const [targetBand, setTargetBand] = useState('500-650')
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE')
  const [removeChoice, setRemoveChoice] = useState<boolean | null>(null)
  const hasSpeakingSources = selectedWords.some((word) => word.speaking_sources?.length)
  const removeAfterAdd = removeChoice ?? !hasSpeakingSources
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  const [isCheckingDecks, setIsCheckingDecks] = useState(false)
  const [checkedDecks, setCheckedDecks] = useState<CheckedDeckInfo[] | null>(null)
  const [serverQuota, setServerQuota] = useState<{
    is_premium: boolean
    owned_count: number
    owned_limit: number | null
  } | null>(null)
  const [createdSuccess, setCreatedSuccess] = useState<{
    deckId: string
    deckName: string
    visibility: 'PRIVATE' | 'PUBLIC'
    removedIds: string[]
  } | null>(null)

  const wordsPayload = useMemo(
    () =>
      selectedWords.map((word) => ({
        lexical_item_id: word.lexical_item_id,
        meaning_index: word.meaning_index,
      })),
    [selectedWords],
  )
  const wordsFingerprint = useMemo(() => JSON.stringify(wordsPayload), [wordsPayload])

  useEffect(() => {
    if (!isOpen) return
    if (selectedCount < MIN_DECK_WORDS && existingDecks.length > 0) {
      setMode('existing')
    } else if (existingDecks.length === 0) {
      setMode('create')
    }
  }, [isOpen, selectedCount, existingDecks.length])

  useEffect(() => {
    if (!isOpen || wordsPayload.length === 0) {
      setCheckedDecks(null)
      return
    }
    let cancelled = false
    setIsCheckingDecks(true)
    vocabularyService
      .checkPackageDecks(wordsPayload)
      .then((res) => {
        if (cancelled) return
        setCheckedDecks(res.decks || [])
        if (res.quota) {
          setServerQuota({
            is_premium: res.quota.is_premium,
            owned_count: res.quota.owned_count,
            owned_limit: res.quota.owned_limit,
          })
        }
        setSelectedDeckIds((prev) =>
          prev.filter((id) => (res.decks || []).some((d) => d.deck_id === id && !d.locked)),
        )
      })
      .catch(() => {
        if (!cancelled) setCheckedDecks(null)
      })
      .finally(() => {
        if (!cancelled) setIsCheckingDecks(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, wordsFingerprint, wordsPayload, checkNonce])

  const isMinCreateSatisfied = selectedCount >= MIN_DECK_WORDS
  const isMaxSatisfied = selectedCount >= 1 && selectedCount <= MAX_DECK_WORDS

  const authUser = useAuthStore((state) => state.user)
  const { data: freeDeckLimits } = useFreeDeckLimitsQuery()
  const ownedDecksLimit =
    serverQuota?.owned_limit ?? freeDeckLimits?.free_owned_decks_limit ?? FREE_MAX_OWNED_DECKS
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const isVipUser = serverQuota ? serverQuota.is_premium : isVocabularyVipUser(authUser)
  const ownedDecksCount =
    serverQuota?.owned_count ?? existingDecks.filter((d) => isDeckOwnedByUser(d, userId)).length
  const isCreateLimitReached = !isVipUser && ownedDecksCount >= ownedDecksLimit
  const remainingOwnedSlots = isVipUser
    ? Number.POSITIVE_INFINITY
    : Math.max(0, ownedDecksLimit - ownedDecksCount)

  const displayDecks = useMemo<CheckedDeckInfo[]>(() => {
    if (checkedDecks) return checkedDecks
    return existingDecks.map((d) => {
      const deckId = d._id || d.id || ''
      const creatorType: 'USER' | 'SYSTEM' =
        (d.creator_type || 'USER').toUpperCase() === 'SYSTEM' ? 'SYSTEM' : 'USER'
      const isOwner = isDeckOwnedByUser(d, userId)
      const count = d.card_count || 0
      const remainingSlots = Math.max(0, MAX_DECK_WORDS - count)
      let lockReason: CheckedDeckInfo['lock_reason'] = null
      if (count >= MAX_DECK_WORDS) lockReason = 'DECK_FULL'
      else if (count + selectedCount > MAX_DECK_WORDS) lockReason = 'DECK_OVERFLOW'
      else if (!isOwner && isCreateLimitReached) lockReason = 'FREE_FORK_LIMIT'
      return {
        deck_id: deckId,
        name: d.name,
        name_vi: d.name_vi || undefined,
        creator_type: creatorType,
        is_owner: isOwner,
        requires_fork: !isOwner,
        card_count: count,
        max_cards: MAX_DECK_WORDS,
        remaining_slots: remainingSlots,
        existing_count: 0,
        new_count: selectedCount,
        existing_keys: [],
        locked: lockReason !== null,
        lock_reason: lockReason,
      }
    })
  }, [checkedDecks, existingDecks, userId, selectedCount, isCreateLimitReached])

  const selectedExistingDecks = useMemo(
    () => displayDecks.filter((d) => selectedDeckIds.includes(d.deck_id) && !d.locked),
    [displayDecks, selectedDeckIds],
  )
  const selectedForkCount = useMemo(
    () => selectedExistingDecks.filter((d) => d.requires_fork).length,
    [selectedExistingDecks],
  )
  const totalNewAddsAcrossDecks = useMemo(
    () => selectedExistingDecks.reduce((sum, d) => sum + d.new_count, 0),
    [selectedExistingDecks],
  )
  const isForkSlotExhaustedBySelection =
    !isVipUser &&
    selectedForkCount >= remainingOwnedSlots &&
    displayDecks.some(
      (d) => !d.locked && d.requires_fork && !selectedDeckIds.includes(d.deck_id),
    )

  const handleToggleDeck = (deck: CheckedDeckInfo) => {
    if (!deck.deck_id || deck.locked) return
    setSelectedDeckIds((prev) => {
      if (prev.includes(deck.deck_id)) {
        return prev.filter((id) => id !== deck.deck_id)
      }
      if (deck.requires_fork && !isVipUser) {
        const currentForks = displayDecks.filter(
          (d) => prev.includes(d.deck_id) && d.requires_fork,
        ).length
        if (currentForks >= remainingOwnedSlots) {
          return prev
        }
      }
      return [...prev, deck.deck_id]
    })
  }

  const canSubmit =
    !isSubmitting &&
    isMaxSatisfied &&
    (mode === 'create'
      ? isMinCreateSatisfied && deckName.trim().length > 0 && !isCreateLimitReached
      : !isCheckingDecks &&
        selectedExistingDecks.length > 0 &&
        (isVipUser || selectedForkCount <= remainingOwnedSlots))

  const handleClose = () => {
    if (isSubmitting) return
    setDeckName('')
    setDeckDescription('')
    setSelectedDeckIds([])
    setMode('create')
    setVisibility('PRIVATE')
    setCreatedSuccess(null)
    setIsCopied(false)
    setRemoveChoice(null)
    onClose()
  }

  const handleSubmit = async () => {
    if (!canSubmit) return

    try {
      setIsSubmitting(true)
      const sortedDeckIds = [...selectedDeckIds].sort()
      const payload = {
        deck_id: mode === 'existing' && sortedDeckIds.length === 1 ? sortedDeckIds[0] : undefined,
        deck_ids: mode === 'existing' ? sortedDeckIds : undefined,
        name: mode === 'create' ? deckName.trim() : undefined,
        description: mode === 'create' ? deckDescription.trim() : undefined,
        visibility,
        settings: { target_band: targetBand },
        words: wordsPayload,
        remove_after_add: removeAfterAdd,
      }
      const storageKey = `vocabulary-package:${userId}`
      const fingerprint = JSON.stringify(payload)
      let prior: { fingerprint: string; key: string } | null = null
      try {
        prior = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
      } catch {}
      const operation =
        prior?.fingerprint === fingerprint ? prior : { fingerprint, key: crypto.randomUUID() }
      sessionStorage.setItem(storageKey, JSON.stringify(operation))
      const result = await vocabularyService.packageSavedWords({
        ...payload,
        operation_id: operation.key,
      })
      await queryClient.invalidateQueries({ queryKey: ['vocabulary'] })
      const targetDeckId = result.deck_id
      const removedIds = result.removed_ids
      sessionStorage.removeItem(storageKey)

      if (mode === 'create') {
        setCreatedSuccess({
          deckId: targetDeckId,
          deckName: deckName.trim(),
          visibility,
          removedIds,
        })
      } else {
        const targetDecksCount = result.target_decks_count ?? selectedExistingDecks.length
        const addedCount = result.added_count ?? totalNewAddsAcrossDecks
        const skippedCount = result.skipped_count ?? 0
        const forkedCount = result.forked_count ?? (result.forked ? 1 : 0)
        const forkNote =
          forkedCount > 0
            ? isVietnamese
              ? forkedCount > 1
                ? `, tách ${forkedCount} bản sao cá nhân`
                : ' (đã tách bản sao cá nhân riêng)'
              : forkedCount > 1
                ? `, forked ${forkedCount} personal copies`
                : ' (forked to personal copy)'
            : ''
        const skippedNote =
          skippedCount > 0
            ? isVietnamese
              ? `, bỏ qua ${skippedCount} lượt từ đã có sẵn`
              : `, skipped ${skippedCount} duplicate(s)`
            : ''
        if (targetDecksCount > 1) {
          showAction(
            isVietnamese
              ? `🎉 Đã thêm vào ${targetDecksCount} bộ thẻ (tổng +${addedCount} lượt thẻ mới${forkNote}${skippedNote}${removeAfterAdd ? ', đã dọn khỏi sổ tay' : ''})!`
              : `🎉 Added to ${targetDecksCount} decks (+${addedCount} new cards total${forkNote}${skippedNote}${removeAfterAdd ? ', cleaned notebook' : ''})!`,
          )
        } else {
          showAction(
            isVietnamese
              ? `🎉 Đã thêm ${addedCount} từ mới vào bộ thẻ${forkNote}${skippedNote}${removeAfterAdd ? ' và dọn khỏi sổ tay' : ''}!`
              : `🎉 Added ${addedCount} new word(s) to deck${forkNote}${skippedNote}${removeAfterAdd ? ' and cleaned notebook' : ''}!`,
          )
        }
        onSuccess(removedIds)
        handleClose()
      }
    } catch (err: unknown) {
      if (mode === 'existing') {
        setCheckNonce((n) => n + 1)
      }
      const quotaErr = extractDeckQuotaError(err)
      if (quotaErr) {
        showAction(
          quotaErr.message ||
            (isVietnamese
              ? `Gói Miễn phí chỉ tạo tối đa ${ownedDecksLimit} bộ thẻ cá nhân. Vui lòng nâng cấp VIP!`
              : `Free plan allows up to ${ownedDecksLimit} personal decks. Upgrade to VIP!`),
        )
        setUpgradeModalOpen(true)
        return
      }
      console.error('Lỗi thêm từ vào bộ thẻ:', err)
      const errMessage =
        err instanceof Error && err.message
          ? err.message
          : isVietnamese
            ? 'Thêm từ vào bộ thẻ thất bại. Vui lòng thử lại!'
            : 'Failed to add words to deck. Try again!'
      showAction(errMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const shareUrl = createdSuccess
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/vocabulary/learn/${createdSuccess.deckId}`
    : ''

  const handleCopyLink = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
    } catch {
      showAction(isVietnamese ? 'Không sao chép được liên kết.' : 'Unable to copy link.')
      return
    }
    setIsCopied(true)
    showAction(isVietnamese ? 'Đã sao chép liên kết bộ thẻ vào bộ nhớ tạm!' : 'Copied link to clipboard!')
    setTimeout(() => setIsCopied(false), 2500)
  }

  const renderLockBadge = (deck: CheckedDeckInfo, isDynamicForkQuotaLocked: boolean) => {
    if (isDynamicForkQuotaLocked) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
          <Lock size={10} />
          {isVietnamese
            ? `Hết slot tách bản sao Free (${selectedForkCount}/${remainingOwnedSlots})`
            : `Free fork slots used (${selectedForkCount}/${remainingOwnedSlots})`}
        </span>
      )
    }
    if (!deck.lock_reason) return null
    if (deck.lock_reason === 'ALL_DUPLICATE') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
          <Lock size={10} />
          {selectedCount === 1
            ? isVietnamese
              ? 'Đã có từ này'
              : 'Word already in deck'
            : isVietnamese
              ? `Đã có đủ ${selectedCount}/${selectedCount} từ`
              : `All ${selectedCount} already in deck`}
        </span>
      )
    }
    if (deck.lock_reason === 'DECK_FULL') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
          <Lock size={10} />
          {isVietnamese ? `Đã đầy ${MAX_DECK_WORDS}/${MAX_DECK_WORDS}` : `Full ${MAX_DECK_WORDS}/${MAX_DECK_WORDS}`}
        </span>
      )
    }
    if (deck.lock_reason === 'DECK_OVERFLOW') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
          <Lock size={10} />
          {isVietnamese
            ? `Còn trống ${deck.remaining_slots} chỗ (cần ${deck.new_count})`
            : `${deck.remaining_slots} slots left (need ${deck.new_count})`}
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
        <Lock size={10} />
        {isVietnamese ? 'Hết slot tạo bộ thẻ Free' : 'Free personal deck limit reached'}
      </span>
    )
  }

  return (
    <>
      <Modal
        open={isOpen}
        onClose={handleClose}
        title={
          createdSuccess
            ? isVietnamese
              ? '🎉 Bộ thẻ đã sẵn sàng!'
              : '🎉 Deck is Ready!'
            : isVietnamese
              ? 'Thêm vào Bộ thẻ Flashcard'
              : 'Add to Flashcard Deck'
        }
        size="lg"
        footer={
          createdSuccess ? null : (
            <div className="flex w-full items-center justify-between">
              <span className="text-[12px] font-medium text-text-tertiary">
                {isVietnamese ? `Đã chọn: ${selectedCount} từ` : `Selected: ${selectedCount} words`}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
                  {isVietnamese ? 'Hủy' : 'Cancel'}
                </Button>
                <Button
                  className="gap-2 bg-primary hover:bg-primary-hover shadow-sm"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>{isVietnamese ? 'Đang xử lý...' : 'Processing...'}</span>
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      <span>
                        {mode === 'create'
                          ? isVietnamese
                            ? `Tạo bộ thẻ & thêm ${selectedCount} từ`
                            : `Create deck & add ${selectedCount} words`
                          : selectedExistingDecks.length === 0
                            ? isVietnamese
                              ? 'Chọn bộ thẻ để thêm'
                              : 'Select deck(s) to add'
                            : selectedExistingDecks.length === 1
                              ? selectedExistingDecks[0].requires_fork
                                ? isVietnamese
                                  ? `Tách bản sao & thêm ${selectedExistingDecks[0].new_count} từ mới`
                                  : `Fork copy & add ${selectedExistingDecks[0].new_count} new`
                                : isVietnamese
                                  ? `Thêm ${selectedExistingDecks[0].new_count} từ vào bộ thẻ`
                                  : `Add ${selectedExistingDecks[0].new_count} words to deck`
                              : selectedForkCount > 0
                                ? isVietnamese
                                  ? `Tách & thêm vào ${selectedExistingDecks.length} bộ thẻ (+${totalNewAddsAcrossDecks})`
                                  : `Fork & add to ${selectedExistingDecks.length} decks (+${totalNewAddsAcrossDecks})`
                                : isVietnamese
                                  ? `Thêm vào ${selectedExistingDecks.length} bộ thẻ (+${totalNewAddsAcrossDecks})`
                                  : `Add to ${selectedExistingDecks.length} decks (+${totalNewAddsAcrossDecks})`}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          )
        }
      >
        {createdSuccess ? (
          <div className="space-y-4 py-1 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <CheckCircle2 size={32} />
            </div>

            <div>
              <h3 className="text-[17px] font-bold text-text-primary">
                {isVietnamese ? 'Tạo bộ thẻ thành công!' : 'Deck Created Successfully!'}
              </h3>
              <p className="mt-1 text-[13px] text-text-secondary">
                {isVietnamese
                  ? `Đã thêm ${selectedCount} từ vào bộ thẻ "${createdSuccess.deckName}"`
                  : `Added ${selectedCount} words to "${createdSuccess.deckName}"`}
              </p>
              <div className="mt-2.5 flex justify-center">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                    createdSuccess.visibility === 'PUBLIC'
                      ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                      : 'bg-primary/10 text-primary'
                  }`}
                >
                  {createdSuccess.visibility === 'PUBLIC' ? <Globe size={13} /> : <Lock size={13} />}
                  <span>
                    {createdSuccess.visibility === 'PUBLIC'
                      ? isVietnamese
                        ? 'Chế độ Công khai (Public)'
                        : 'Public Deck'
                      : isVietnamese
                        ? 'Chế độ Riêng tư (Private)'
                        : 'Private Deck'}
                  </span>
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-subtle p-3.5 text-left">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] font-bold text-text-primary flex items-center gap-1.5">
                  <Share2 size={13} className="text-primary" />
                  {isVietnamese ? 'Liên kết trực tiếp tới bộ thẻ' : 'Direct link to deck'}
                </span>
                <span className="text-[11px] text-text-tertiary">
                  {createdSuccess.visibility === 'PUBLIC'
                    ? isVietnamese
                      ? 'Người khác có thể mở link để học'
                      : 'Anyone with link can study'
                    : isVietnamese
                      ? 'Chỉ bạn có thể mở học'
                      : 'Only you can study'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={shareUrl}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-[12px] text-text-secondary font-mono select-all focus:outline-none"
                />
                <Button
                  size="sm"
                  variant={isCopied ? 'default' : 'outline'}
                  className="shrink-0 gap-1.5 text-[12px]"
                  onClick={handleCopyLink}
                >
                  {isCopied ? <Check size={14} /> : <Copy size={14} />}
                  <span>
                    {isCopied
                      ? isVietnamese
                        ? 'Đã sao chép'
                        : 'Copied'
                      : isVietnamese
                        ? 'Sao chép link'
                        : 'Copy Link'}
                  </span>
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/70">
              <Button
                variant="outline"
                onClick={() => {
                  onSuccess(createdSuccess.removedIds)
                  handleClose()
                }}
              >
                {isVietnamese ? 'Hoàn tất & Đóng' : 'Done & Close'}
              </Button>
              <Button
                className="gap-1.5 bg-primary hover:bg-primary-hover shadow-sm"
                onClick={() => {
                  onSuccess(createdSuccess.removedIds)
                  handleClose()
                  navigate(`/vocabulary/learn/${createdSuccess.deckId}`)
                }}
              >
                <ExternalLink size={14} />
                <span>{isVietnamese ? 'Vào học ngay' : 'Study Now'}</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
              <div className="flex items-start gap-2.5">
                <Sparkles size={18} className="shrink-0 text-primary mt-0.5" />
                <div className="text-[12px] text-text-secondary">
                  <p className="font-bold text-text-primary">
                    {isVietnamese ? 'Quy tắc thêm & đóng gói bộ thẻ:' : 'Deck Packaging Rules:'}
                  </p>
                  <p className="mt-0.5">
                    {isVietnamese
                      ? `Tạo bộ thẻ mới cần ${MIN_DECK_WORDS}–${MAX_DECK_WORDS} từ. Thêm vào bộ thẻ có sẵn hỗ trợ chọn 1 hoặc nhiều bộ cùng lúc từ 1 từ (tối đa ${MAX_DECK_WORDS} thẻ/bộ, tự động khóa nếu từ đã tồn tại).`
                      : `New decks require ${MIN_DECK_WORDS}–${MAX_DECK_WORDS} words. Existing decks support selecting one or multiple decks at once from 1 word (max ${MAX_DECK_WORDS} cards/deck; decks with duplicates are locked).`}
                  </p>
                </div>
              </div>
            </div>

            {mode === 'create' && !isMinCreateSatisfied && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 p-3 text-[12px] font-semibold text-amber-700 dark:text-amber-300">
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>
                    {isVietnamese
                      ? `Tạo bộ thẻ mới cần ít nhất ${MIN_DECK_WORDS} từ (hiện tại: ${selectedCount}/${MIN_DECK_WORDS}). Bạn có thể chuyển sang tab "Chọn bộ thẻ có sẵn" để thêm ngay ${selectedCount} từ này.`
                      : `Creating a new deck requires at least ${MIN_DECK_WORDS} words (current: ${selectedCount}/${MIN_DECK_WORDS}). Switch to "Existing Deck" to add them right away.`}
                  </span>
                </div>
                {displayDecks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMode('existing')}
                    className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600 cursor-pointer"
                  >
                    {isVietnamese ? 'Chọn bộ sẵn' : 'Existing'}
                  </button>
                )}
              </div>
            )}

            {(isCreateLimitReached &&
              (mode === 'create' || displayDecks.some((d) => d.lock_reason === 'FREE_FORK_LIMIT'))) ||
            (mode === 'existing' && isForkSlotExhaustedBySelection) ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[12px] font-semibold text-amber-700 dark:text-amber-300">
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>
                    {isCreateLimitReached
                      ? isVietnamese
                        ? `Gói Miễn phí chỉ tạo tối đa ${ownedDecksLimit} bộ thẻ cá nhân (${ownedDecksCount}/${ownedDecksLimit}). Nâng cấp VIP để tạo & tách bản sao không giới hạn.`
                        : `Free plan allows max ${ownedDecksLimit} personal decks (${ownedDecksCount}/${ownedDecksLimit}). Upgrade to VIP for unlimited decks.`
                      : isVietnamese
                        ? `Bạn đã dùng hết ${selectedForkCount}/${remainingOwnedSlots} slot tách bản sao cá nhân còn lại của gói Miễn phí. Bỏ chọn 1 bộ cộng đồng/hệ thống hoặc nâng cấp VIP để chọn thêm.`
                        : `You used all ${selectedForkCount}/${remainingOwnedSlots} remaining Free fork slots. Deselect a community/system deck or upgrade to VIP to select more.`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(true)}
                  className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-600 transition-colors cursor-pointer"
                >
                  {isVietnamese ? 'Nâng cấp VIP' : 'Go VIP'}
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => setMode('existing')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-[13px] font-bold transition ${
                  mode === 'existing'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Layers3 size={15} />
                <span>
                  {isVietnamese ? `Chọn bộ thẻ có sẵn (${displayDecks.length})` : `Existing Deck (${displayDecks.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode('create')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-[13px] font-bold transition ${
                  mode === 'create'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Plus size={15} />
                <span>{isVietnamese ? 'Tạo bộ thẻ mới' : 'Create New Deck'}</span>
              </button>
            </div>

            {mode === 'create' && (
              <div className="space-y-3 rounded-2xl border border-border p-4">
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-text-primary">
                    {isVietnamese ? 'Tên bộ thẻ *' : 'Deck Name *'}
                  </label>
                  <Input
                    placeholder={isVietnamese ? 'VD: Từ vựng TOEIC Part 7 tuần 1...' : 'E.g: TOEIC Part 7 Week 1...'}
                    value={deckName}
                    onChange={(e) => setDeckName(e.target.value)}
                    maxLength={60}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-bold text-text-primary">
                    {isVietnamese ? 'Mô tả bộ thẻ (tùy chọn)' : 'Description (optional)'}
                  </label>
                  <Input
                    placeholder={isVietnamese ? 'VD: Các từ hay gặp trong hợp đồng...' : 'E.g: Common contract terms...'}
                    value={deckDescription}
                    onChange={(e) => setDeckDescription(e.target.value)}
                    maxLength={120}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-bold text-text-primary">
                    {isVietnamese ? 'Mục tiêu điểm số (Target Band)' : 'Target Band'}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {['350-500', '500-650', '650-800', '800-990'].map((band) => (
                      <button
                        key={band}
                        type="button"
                        onClick={() => setTargetBand(band)}
                        className={`rounded-xl py-1.5 text-[11px] font-bold transition ${
                          targetBand === band
                            ? 'bg-primary text-white shadow-sm ring-2 ring-primary/30'
                            : 'bg-surface-subtle text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                        }`}
                      >
                        {band}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-bold text-text-primary">
                    {isVietnamese ? 'Quyền riêng tư (Mặc định: Riêng tư)' : 'Privacy (Default: Private)'}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setVisibility('PRIVATE')}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        visibility === 'PRIVATE'
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-border bg-surface hover:border-primary/40'
                      }`}
                    >
                      <Lock
                        size={16}
                        className={`mt-0.5 shrink-0 ${
                          visibility === 'PRIVATE' ? 'text-primary' : 'text-text-tertiary'
                        }`}
                      />
                      <div>
                        <span className="block text-[12px] font-bold text-text-primary">
                          {isVietnamese ? 'Riêng tư (Chỉ mình tôi)' : 'Private (Only me)'}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-text-tertiary leading-tight">
                          {isVietnamese
                            ? 'Chỉ bạn mới có thể thấy và học bộ thẻ này'
                            : 'Only you can view and study'}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setVisibility('PUBLIC')}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        visibility === 'PUBLIC'
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-border bg-surface hover:border-primary/40'
                      }`}
                    >
                      <Globe
                        size={16}
                        className={`mt-0.5 shrink-0 ${
                          visibility === 'PUBLIC' ? 'text-primary' : 'text-text-tertiary'
                        }`}
                      />
                      <div>
                        <span className="block text-[12px] font-bold text-text-primary">
                          {isVietnamese ? 'Công khai (Chia sẻ)' : 'Public (Shared)'}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-text-tertiary leading-tight">
                          {isVietnamese
                            ? 'Chia sẻ lên cộng đồng và gửi link cho mọi người'
                            : 'Share to community & direct link'}
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {mode === 'existing' && (
              <div className="space-y-3">
                {isCheckingDecks ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle p-6 text-xs text-text-secondary">
                    <Loader2 size={16} className="animate-spin text-primary" />
                    <span>
                      {isVietnamese
                        ? 'Đang kiểm tra từ trùng lặp trong các bộ thẻ của bạn...'
                        : 'Checking for duplicate words across your decks...'}
                    </span>
                  </div>
                ) : displayDecks.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-text-secondary">
                      <span>
                        {isVietnamese
                          ? 'Có thể chọn 1 hoặc nhiều bộ thẻ cùng lúc'
                          : 'You can select one or multiple decks at once'}
                      </span>
                      {selectedExistingDecks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedDeckIds([])}
                          className="font-semibold text-rose-500 hover:underline cursor-pointer"
                        >
                          {isVietnamese
                            ? `Bỏ chọn (${selectedExistingDecks.length})`
                            : `Clear (${selectedExistingDecks.length})`}
                        </button>
                      )}
                    </div>

                    <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                      {displayDecks.map((deck, idx) => {
                        const isSelected = selectedDeckIds.includes(deck.deck_id)
                        const isDynamicForkQuotaLocked =
                          !deck.locked &&
                          !isSelected &&
                          deck.requires_fork &&
                          !isVipUser &&
                          selectedForkCount >= remainingOwnedSlots
                        const isLocked = deck.locked || isDynamicForkQuotaLocked

                        return (
                          <button
                            key={deck.deck_id || idx}
                            type="button"
                            disabled={isLocked || !deck.deck_id}
                            onClick={() => handleToggleDeck(deck)}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                              isSelected
                                ? 'border-primary bg-primary/5 ring-1 ring-primary cursor-pointer'
                                : isLocked
                                  ? 'opacity-60 cursor-not-allowed border-border/60 bg-surface-subtle'
                                  : 'border-border hover:border-primary/50 bg-surface cursor-pointer'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                                  isSelected
                                    ? 'border-primary bg-primary text-white'
                                    : isLocked
                                      ? 'border-border/60 bg-surface-subtle text-text-tertiary'
                                      : 'border-border bg-surface text-transparent'
                                }`}
                              >
                                {isLocked ? (
                                  <Lock size={11} className="text-text-tertiary" />
                                ) : isSelected ? (
                                  <Check size={12} strokeWidth={3} />
                                ) : null}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="truncate text-[13px] font-bold text-text-primary">
                                    {isVietnamese && deck.name_vi ? deck.name_vi : deck.name}
                                  </span>
                                  {deck.is_owner ? (
                                    <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                                      {isVietnamese ? 'Cá nhân' : 'Personal'}
                                    </span>
                                  ) : deck.creator_type === 'SYSTEM' ? (
                                    <span className="inline-flex items-center gap-0.5 rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-600 dark:text-sky-400">
                                      <ShieldCheck size={10} />
                                      {isVietnamese ? 'Hệ thống' : 'System'}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                      <Users size={10} />
                                      {isVietnamese ? 'Cộng đồng' : 'Community'}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-text-tertiary">
                                  <span className="tabular-nums">
                                    {deck.card_count}/{deck.max_cards} {isVietnamese ? 'thẻ' : 'cards'}
                                  </span>
                                  {renderLockBadge(deck, isDynamicForkQuotaLocked)}
                                  {!isLocked && deck.existing_count > 0 && (
                                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                                      {isVietnamese
                                        ? `Đã có ${deck.existing_count}/${selectedCount} từ · Sẽ thêm ${deck.new_count} từ mới`
                                        : `${deck.existing_count}/${selectedCount} already exist · Will add ${deck.new_count} new`}
                                    </span>
                                  )}
                                  {!isLocked && deck.existing_count === 0 && isSelected && (
                                    <span className="font-semibold text-primary">
                                      {isVietnamese
                                        ? `Sẽ thêm +${deck.new_count} từ mới`
                                        : `Will add +${deck.new_count} new`}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    {selectedExistingDecks.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-[11px] font-semibold text-primary">
                        <span>
                          {isVietnamese
                            ? `Đã chọn ${selectedExistingDecks.length} bộ thẻ · Tổng +${totalNewAddsAcrossDecks} lượt thẻ mới`
                            : `Selected ${selectedExistingDecks.length} deck(s) · +${totalNewAddsAcrossDecks} new card additions`}
                        </span>
                        {selectedForkCount > 0 && (
                          <span className="text-indigo-600 dark:text-indigo-400">
                            {isVietnamese
                              ? `Tách ${selectedForkCount} bản sao cá nhân`
                              : `Forking ${selectedForkCount} personal cop${selectedForkCount > 1 ? 'ies' : 'y'}`}
                          </span>
                        )}
                      </div>
                    )}

                    {selectedForkCount > 0 && (
                      <div className="flex items-start gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3 text-[11px] text-text-secondary">
                        <GitFork size={14} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <span>
                          {isVietnamese
                            ? selectedForkCount > 1
                              ? `Bạn đã chọn ${selectedForkCount} bộ thẻ lưu từ Hệ thống / Cộng đồng. Khi thêm từ mới, hệ thống sẽ tự tách thành ${selectedForkCount} bản sao cá nhân riêng (giữ nguyên tiến độ SRS của bạn) để không ảnh hưởng bộ thẻ gốc.`
                              : 'Đây là bộ thẻ lưu từ Hệ thống / Cộng đồng. Khi thêm từ mới, hệ thống sẽ tự tách thành bản sao cá nhân riêng (giữ nguyên tiến độ SRS của bạn) để không ảnh hưởng bộ thẻ gốc.'
                            : selectedForkCount > 1
                              ? `You selected ${selectedForkCount} System/Community decks. Adding words will create ${selectedForkCount} private copies (keeping your SRS progress) without modifying the original decks.`
                              : 'This deck is saved from System/Community. Adding words will create your own private copy (keeping your SRS progress) without changing the original deck.'}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-4 text-center text-[13px] text-text-secondary">
                    {isVietnamese
                      ? 'Bạn chưa có bộ thẻ cá nhân hoặc bộ thẻ đang học nào. Hãy lưu bộ thẻ có sẵn hoặc chọn đủ 5 từ để tạo bộ thẻ mới!'
                      : 'No personal or enrolled decks found. Save an existing deck or select 5+ words to create a new deck!'}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-border bg-surface-subtle p-3.5">
              {hasSpeakingSources && (
                <p className="mb-2 text-xs text-text-secondary">
                  {isVietnamese
                    ? 'Các từ này có nguồn từ bài Speaking. Mặc định giữ trong Sổ tay để bạn quay lại nghe lỗi gốc; chọn xóa sẽ gỡ các liên kết này khỏi Sổ tay.'
                    : 'These words have Speaking sources. They stay in your notebook by default so you can replay the original mistakes; removal also removes those notebook links.'}
                </p>
              )}
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={removeAfterAdd}
                  onChange={(e) => setRemoveChoice(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <div className="text-[12px]">
                  <span className="font-bold text-text-primary flex items-center gap-1.5">
                    <Trash2 size={13} className="text-rose-500" />
                    {isVietnamese
                      ? 'Xóa các từ này khỏi Sổ tay sau khi thêm vào bộ thẻ'
                      : 'Remove these words from Notebook after adding to deck'}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-text-tertiary">
                    {isVietnamese
                      ? 'Giúp sổ tay gọn gàng để bạn tập trung ôn luyện các từ này qua Flashcard & SRS.'
                      : 'Keep your notebook clean and focus on studying these words via Flashcards & SRS.'}
                  </span>
                </div>
              </label>
            </div>
          </div>
        )}
      </Modal>

      <UpgradeModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
      />
    </>
  )
}
