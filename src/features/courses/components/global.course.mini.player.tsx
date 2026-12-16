// Trình phát bài giảng thu nhỏ toàn cục quản lý phát nền, hiệu ứng chuyển cảnh và đồng bộ khi phóng to.
'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useNavigate } from '@/lib/navigation'
import { CourseMiniPlayer } from '@/features/courses/components/course.mini.player'
import { useCourseMiniPlayerStore } from '@/features/courses/store/course.mini.player.store'
import { isDirectVideoUrl } from '@/features/courses/types/player.types'
import { resolveMediaUrl } from '@/utils/media.utils'
import type { Lesson } from '@/features/courses/types/course'

export interface MaximizeMiniPlayerDetail {
  courseId: string
  lessonId: string
  currentTime: number
  isPlaying: boolean
  volume: number
  isMuted: boolean
}

export function GlobalCourseMiniPlayer() {
  const navigate = useNavigate()
  const pathname = usePathname()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const currentUrlRef = useRef<string>('')
  const pendingSeekRef = useRef<number>(0)
  const isSeekingRef = useRef<boolean>(false)
  const seekDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const {
    isOpen,
    lesson,
    courseId,
    courseTitle,
    courseThumbnail,
    effectiveVideoUrl,
    currentTime,
    duration,
    isPlaying,
    volume,
    isMuted,
    hasNextLesson,
    hasPrevLesson,
    closeMiniPlayer,
    setIsPlaying,
    setCurrentTime,
    setDuration,
    setVolume,
    setIsMuted,
    nextLesson,
    prevLesson,
  } = useCourseMiniPlayerStore()

  const [isVisible, setIsVisible] = useState(false)
  const [renderedSnapshot, setRenderedSnapshot] = useState<{
    lesson: Lesson
    courseTitle: string
    courseThumbnail: string
  } | null>(null)

  const resolvedUrl = useMemo(() => {
    if (!effectiveVideoUrl) return ''
    if (
      effectiveVideoUrl.includes('youtube.com') ||
      effectiveVideoUrl.includes('youtu.be') ||
      effectiveVideoUrl.includes('vimeo.com')
    ) {
      return effectiveVideoUrl
    }
    return resolveMediaUrl(effectiveVideoUrl)
  }, [effectiveVideoUrl])

  const isDirect = useMemo(() => isDirectVideoUrl(resolvedUrl), [resolvedUrl])

  useEffect(() => {
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }

    if (isOpen && lesson) {
      let innerRaf = 0
      const enterRaf = requestAnimationFrame(() => {
        setRenderedSnapshot({
          lesson,
          courseTitle,
          courseThumbnail,
        })
        innerRaf = requestAnimationFrame(() => setIsVisible(true))
      })
      return () => {
        cancelAnimationFrame(enterRaf)
        if (innerRaf) cancelAnimationFrame(innerRaf)
      }
    }

    currentUrlRef.current = ''
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause()
    }

    const exitRaf = requestAnimationFrame(() => {
      setIsVisible(false)
      exitTimerRef.current = setTimeout(() => {
        setRenderedSnapshot(null)
      }, 260)
    })

    return () => {
      cancelAnimationFrame(exitRaf)
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current)
        exitTimerRef.current = null
      }
    }
  }, [isOpen, lesson, courseTitle, courseThumbnail])

  useEffect(() => {
    const video = videoRef.current
    if (!isOpen || !video || !resolvedUrl || !isDirect) return
    if (currentUrlRef.current !== resolvedUrl) {
      currentUrlRef.current = resolvedUrl
      pendingSeekRef.current = currentTime
      video.src = resolvedUrl
      video.volume = Math.max(0, Math.min(1, volume))
      video.muted = isMuted
      video.load()
      if (isPlaying) {
        video.play().catch(() => {})
      }
    }
  }, [isOpen, resolvedUrl, isDirect, isPlaying, currentTime, volume, isMuted])

  useEffect(() => {
    const video = videoRef.current
    if (!isOpen || !video) return
    if (isPlaying) {
      if (video.paused) {
        video.play().catch(() => {})
      }
    } else if (!video.paused) {
      video.pause()
    }
  }, [isOpen, isPlaying])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.volume = Math.max(0, Math.min(1, volume))
    video.muted = isMuted
  }, [volume, isMuted])

  useEffect(() => {
    return () => {
      if (seekDebounceTimerRef.current) {
        clearTimeout(seekDebounceTimerRef.current)
      }
    }
  }, [])

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) {
      setIsPlaying(!isPlaying)
      return
    }
    if (video.paused) {
      setIsPlaying(true)
      video.play().catch(() => {})
    } else {
      video.pause()
      setIsPlaying(false)
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('lingosphere:toggle-play'))
    }
  }, [isPlaying, setIsPlaying])

  const handleSeek = useCallback(
    (time: number) => {
      const target = Math.max(0, Math.min(duration || 1000, time))
      isSeekingRef.current = true
      if (seekDebounceTimerRef.current) {
        clearTimeout(seekDebounceTimerRef.current)
      }
      seekDebounceTimerRef.current = setTimeout(() => {
        isSeekingRef.current = false
      }, 350)

      setCurrentTime(target)
      const video = videoRef.current
      if (video) {
        try {
          video.currentTime = target
        } catch {
          pendingSeekRef.current = target
        }
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('lingosphere:seek-video', { detail: { time: target } }),
        )
      }
    },
    [duration, setCurrentTime],
  )

  const handleVolumeChange = useCallback(
    (newVol: number) => {
      const clamped = Math.max(0, Math.min(1, newVol))
      setVolume(clamped)
      setIsMuted(clamped === 0)
      const video = videoRef.current
      if (video) {
        video.volume = clamped
        video.muted = clamped === 0
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('lingosphere:set-volume', {
            detail: { volume: clamped },
          }),
        )
      }
    },
    [setVolume, setIsMuted],
  )

  const handleToggleMute = useCallback(() => {
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    const video = videoRef.current
    if (video) {
      video.muted = nextMuted
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('lingosphere:set-volume', {
          detail: { volume: nextMuted ? 0 : volume || 1 },
        }),
      )
    }
  }, [isMuted, volume, setIsMuted])

  const handleMaximize = useCallback(() => {
    if (!lesson || !courseId) return
    const handoffDetail: MaximizeMiniPlayerDetail = {
      courseId,
      lessonId: lesson.id,
      currentTime,
      isPlaying,
      volume,
      isMuted,
    }
    const pathSegments = (pathname || '').split('/').filter(Boolean)
    const isOnSameCoursePage = Boolean(
      pathSegments.length === 2 &&
        pathSegments[0] === 'course' &&
        pathSegments[1].includes(courseId),
    )

    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause()
    }
    closeMiniPlayer()

    if (isOnSameCoursePage && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<MaximizeMiniPlayerDetail>(
          'lingosphere:maximize-mini-player',
          { detail: handoffDetail },
        ),
      )
      return
    }

    const targetUrl = `/course/${courseId}?lesson=${lesson.id}&t=${Math.round(currentTime)}`
    navigate(targetUrl)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [
    lesson,
    courseId,
    currentTime,
    isPlaying,
    volume,
    isMuted,
    pathname,
    closeMiniPlayer,
    navigate,
  ])

  const handleNextLesson = useCallback(() => {
    if (hasNextLesson) {
      nextLesson()
    } else {
      handleSeek(Math.min(duration || 1000, currentTime + 10))
    }
  }, [hasNextLesson, nextLesson, handleSeek, duration, currentTime])

  const handlePrevLesson = useCallback(() => {
    if (hasPrevLesson) {
      prevLesson()
    } else {
      handleSeek(Math.max(0, currentTime - 10))
    }
  }, [hasPrevLesson, prevLesson, handleSeek, currentTime])

  const activeLesson = isOpen ? lesson : renderedSnapshot?.lesson ?? null
  if (!activeLesson) return null

  return (
    <>
      {isOpen && isDirect && resolvedUrl && (
        <video
          ref={videoRef}
          playsInline
          className="pointer-events-none absolute -left-[9999px] -top-[9999px] h-1 w-1 opacity-0"
          onLoadedMetadata={() => {
            const video = videoRef.current
            if (video?.duration && !isNaN(video.duration)) {
              setDuration(video.duration)
            }
            if (pendingSeekRef.current > 0 && video) {
              video.currentTime = pendingSeekRef.current
              pendingSeekRef.current = 0
            }
          }}
          onCanPlay={() => {
            const video = videoRef.current
            if (pendingSeekRef.current > 0 && video) {
              video.currentTime = pendingSeekRef.current
              pendingSeekRef.current = 0
            }
            if (isPlaying && video && video.paused) {
              video.play().catch(() => {})
            }
          }}
          onDurationChange={() => {
            const video = videoRef.current
            if (video?.duration && !isNaN(video.duration)) {
              setDuration(video.duration)
            }
          }}
          onSeeking={() => {
            isSeekingRef.current = true
          }}
          onSeeked={() => {
            isSeekingRef.current = false
          }}
          onTimeUpdate={() => {
            const video = videoRef.current
            if (
              video &&
              !video.seeking &&
              !isSeekingRef.current &&
              !isNaN(video.currentTime)
            ) {
              setCurrentTime(video.currentTime)
            }
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      <CourseMiniPlayer
        lesson={activeLesson}
        courseTitle={isOpen ? courseTitle : renderedSnapshot?.courseTitle}
        courseThumbnail={
          isOpen ? courseThumbnail : renderedSnapshot?.courseThumbnail
        }
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        isVisible={isVisible}
        hasNextLesson={hasNextLesson}
        hasPrevLesson={hasPrevLesson}
        onTogglePlay={handleTogglePlay}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
        onSeek={handleSeek}
        onNextLesson={handleNextLesson}
        onPrevLesson={handlePrevLesson}
        onMaximize={handleMaximize}
        onClose={closeMiniPlayer}
      />
    </>
  )
}
