// Trình phát âm thanh hiệu ứng phản hồi bài tập độc lập trên trình duyệt, tuân thủ cài đặt tài khoản.
'use client'

import { settingsStore } from '@/features/settings/store/settings.store'

export type LearningSoundEffect = 'correct' | 'incorrect'

const SOUND_SOURCES: Record<LearningSoundEffect, string> = {
  correct: '/audio/answer.correct.wav',
  incorrect: '/audio/answer.incorrect.wav',
}

let activeAudio: HTMLAudioElement | null = null
let activeEffect: LearningSoundEffect | null = null
let lifecycleBound = false

function isSoundEffectsAllowed(): boolean {
  const snapshot = settingsStore.getSnapshot()
  return (
    snapshot.status === 'ready' &&
    snapshot.data?.soundEffects === true
  )
}

function bindLifecycleOnce(): void {
  if (lifecycleBound || typeof window === 'undefined') return
  lifecycleBound = true

  settingsStore.subscribe(() => {
    if (!isSoundEffectsAllowed()) {
      stopLearningSoundEffects()
    }
  })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
      stopLearningSoundEffects()
    }
  })

  window.addEventListener('pagehide', () => {
    stopLearningSoundEffects()
  })
}

export function stopLearningSoundEffects(): void {
  if (!activeAudio) return
  try {
    activeAudio.pause()
    activeAudio.currentTime = 0
  } catch {
    void 0
  }
}

function playEffectAsset(effect: LearningSoundEffect): boolean {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return false
  }
  if (document.visibilityState !== 'visible') return false

  bindLifecycleOnce()
  stopLearningSoundEffects()

  try {
    if (!activeAudio || activeEffect !== effect) {
      activeAudio = new Audio(SOUND_SOURCES[effect])
      activeAudio.preload = 'auto'
      activeAudio.volume = 0.65
      activeEffect = effect
    } else {
      activeAudio.currentTime = 0
    }
    const playPromise = activeAudio.play()
    if (playPromise && typeof playPromise.catch === 'function') {
      void playPromise.catch(() => undefined)
    }
    return true
  } catch {
    return false
  }
}

export function playLearningSoundEffect(effect: LearningSoundEffect): boolean {
  if (!isSoundEffectsAllowed()) return false
  return playEffectAsset(effect)
}

export function previewLearningSoundEffect(
  effect: LearningSoundEffect = 'correct',
): boolean {
  return playEffectAsset(effect)
}
