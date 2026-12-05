// Trình phát video bài học hỗ trợ chuyển cảnh phóng to thu nhỏ mượt mà với mini player.
'use client'

import { useCallback, useEffect, useMemo } from 'react'
import Image from 'next/image'
import {
  FastForward,
  Maximize2,
  Pause,
  Play,
  Rewind,
  Tv,
} from 'lucide-react'
import type { Lesson } from '@/features/courses/types/course'
import { PlayerControlsBar } from '@/features/courses/components/player.controls.bar'
import { PlayerEndscreen } from '@/features/courses/components/player.endscreen'
import { PlayerShortcutsModal } from '@/features/courses/components/player.shortcuts.modal'
import {
  courseMiniPlayerStore,
  useCourseMiniPlayerStore,
  type CourseMiniPlayerPlaylistItem,
} from '@/features/courses/store/course.mini.player.store'
import { useLessonVideoPlayer } from '@/features/courses/hooks/use.lesson.video.player'
import { formatTime } from '@/features/courses/types/player.types'
import { resolveMediaUrl } from '@/utils/media.utils'
import type { MaximizeMiniPlayerDetail } from '@/features/courses/components/global.course.mini.player'

interface LessonPlayerProps {
  lesson: Lesson
  courseId?: string
  courseTitle?: string
  courseThumbnail?: string
  isTrial?: boolean
  activeTab?: string
  activeSidebarTab?: string
  playlist?: CourseMiniPlayerPlaylistItem[]
  onOpenCheckout?: () => void
  onProgress?: (lessonId: string, progress: number) => void
  onLessonComplete?: (lessonId: string) => void
  onTimeUpdate?: (currentTime: number) => void
  onNextLesson?: () => void
  onPrevLesson?: () => void
  hasNextLesson?: boolean
  hasPrevLesson?: boolean
  onAddNoteAtTimestamp?: (seconds: number) => void
  onDurationChange?: (lessonId: string, durationSec: number) => void
}

export function LessonPlayer({
  lesson,
  courseId,
  courseTitle,
  courseThumbnail,
  isTrial = false,
  playlist,
  onOpenCheckout,
  onProgress,
  onLessonComplete,
  onTimeUpdate,
  onNextLesson,
  onPrevLesson,
  hasNextLesson = false,
  hasPrevLesson = false,
  onAddNoteAtTimestamp,
  onDurationChange,
}: LessonPlayerProps) {
  const miniState = useCourseMiniPlayerStore()
  const isMiniPlayer = miniState.isOpen && miniState.courseId === (courseId || '')

  const resolvedThumb = useMemo(() => {
    if (!courseThumbnail) return ''
    return resolveMediaUrl(courseThumbnail)
  }, [courseThumbnail])

  useEffect(() => {
    if (isMiniPlayer && playlist && playlist.length > 0) {
      const curIdx = playlist.findIndex((p) => p.id === lesson.id)
      const vIdx = curIdx >= 0 ? curIdx : 0
      courseMiniPlayerStore.getState().updatePlayback({
        playlist,
        currentLessonIndex: vIdx,
        hasNextLesson: vIdx < playlist.length - 1,
        hasPrevLesson: vIdx > 0,
      })
    }
  }, [playlist, lesson.id, isMiniPlayer])

  useEffect(() => {
    const handleNext = () => onNextLesson?.()
    const handlePrev = () => onPrevLesson?.()
    window.addEventListener('lingosphere:course-next-lesson', handleNext)
    window.addEventListener('lingosphere:course-prev-lesson', handlePrev)
    return () => {
      window.removeEventListener('lingosphere:course-next-lesson', handleNext)
      window.removeEventListener('lingosphere:course-prev-lesson', handlePrev)
    }
  }, [onNextLesson, onPrevLesson])

  const {
    containerRef,
    videoRef,
    progressBarRef,
    countdownIntervalRef,
    isPlaying,
    setIsPlaying,
    currentTime,
    duration,
    setDuration,
    bufferedPercent,
    volume,
    isMuted,
    playbackSpeed,
    isTheater,
    setIsTheater,
    isFullscreen,
    showControls,
    setShowControls,
    isBuffering,
    setIsBuffering,
    autoPlayNext,
    setAutoPlayNext,
    hoverTime,
    setHoverTime,
    hoverPosition,
    setHoverPosition,
    showSettingsMenu,
    setShowSettingsMenu,
    showShortcutsModal,
    setShowShortcutsModal,
    actionFeedback,
    showEndedScreen,
    setShowEndedScreen,
    countdownSeconds,
    isDirectVideo,
    effectiveVideoUrl,
    resetControlsTimeout,
    togglePlay,
    toggleMute,
    handleVolumeChange,
    seekRelative,
    seekToTime,
    handleSpeedChange,
    toggleFullscreen,
    togglePip,
    handleTimeUpdate,
    handleEnded,
    handleTimelineClick,
    handleTimelineMouseMove,
  } = useLessonVideoPlayer({
    lesson,
    courseId,
    hasNextLesson,
    onProgress,
    onLessonComplete,
    onTimeUpdate,
    onNextLesson,
    onDurationChange,
  })

  const restorePlaybackFromMini = useCallback(
    (detail: {
      currentTime: number
      isPlaying: boolean
      volume: number
      isMuted: boolean
    }) => {
      seekToTime(detail.currentTime)
      handleVolumeChange(detail.volume)
      if (detail.isMuted && detail.volume > 0) {
        toggleMute()
      }
      if (detail.isPlaying) {
        videoRef.current
          ?.play()
          .then(() => setIsPlaying(true))
          .catch(() => {})
      } else {
        videoRef.current?.pause()
        setIsPlaying(false)
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    },
    [handleVolumeChange, seekToTime, setIsPlaying, toggleMute, videoRef],
  )

  useEffect(() => {
    const handleMaximizeEvent = (event: Event) => {
      const customEvent = event as CustomEvent<MaximizeMiniPlayerDetail>
      if (!customEvent.detail || customEvent.detail.courseId !== (courseId || '')) {
        return
      }
      restorePlaybackFromMini(customEvent.detail)
    }
    window.addEventListener(
      'lingosphere:maximize-mini-player',
      handleMaximizeEvent,
    )
    return () => {
      window.removeEventListener(
        'lingosphere:maximize-mini-player',
        handleMaximizeEvent,
      )
    }
  }, [courseId, restorePlaybackFromMini])

  const handleRestoreFromPlaceholder = () => {
    const snapshot = courseMiniPlayerStore.getState()
    courseMiniPlayerStore.getState().closeMiniPlayer()
    restorePlaybackFromMini({
      currentTime: snapshot.currentTime,
      isPlaying: snapshot.isPlaying,
      volume: snapshot.volume,
      isMuted: snapshot.isMuted,
    })
  }

  const handleToggleMiniPlayer = () => {
    if (isMiniPlayer) {
      handleRestoreFromPlaceholder()
      return
    }
    const wasPlaying = Boolean(
      videoRef.current && !videoRef.current.paused && isPlaying,
    )
    videoRef.current?.pause()
    setIsPlaying(false)
    const curIndex = playlist
      ? playlist.findIndex((item) => item.id === lesson.id)
      : -1
    const validIndex = curIndex >= 0 ? curIndex : 0
    courseMiniPlayerStore.getState().openMiniPlayer({
      lesson,
      courseId: courseId || '',
      courseTitle: courseTitle || '',
      courseThumbnail: courseThumbnail || '',
      effectiveVideoUrl: effectiveVideoUrl || '',
      currentTime,
      duration,
      isPlaying: wasPlaying,
      volume,
      isMuted,
      playlist: playlist || [],
      currentLessonIndex: validIndex,
      hasNextLesson:
        playlist && playlist.length > 0
          ? validIndex < playlist.length - 1
          : hasNextLesson,
      hasPrevLesson:
        playlist && playlist.length > 0 ? validIndex > 0 : hasPrevLesson,
    })
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={resetControlsTimeout}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className={`relative w-full select-none overflow-hidden bg-black font-sans group transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isFullscreen
          ? 'h-screen w-screen'
          : isTheater && !isMiniPlayer
            ? 'aspect-21/9 max-h-[85vh]'
            : 'aspect-video rounded-3xl border border-border/80 shadow-2xl'
      }`}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className={`relative flex h-full w-full items-center justify-center bg-black transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMiniPlayer
            ? 'pointer-events-none scale-[0.97] opacity-0'
            : 'scale-100 opacity-100'
        }`}
      >
        {isDirectVideo && effectiveVideoUrl ? (
          <video
            ref={videoRef}
            playsInline
            controlsList="nodownload"
            onContextMenu={(e) => e.preventDefault()}
            className="h-full w-full cursor-pointer object-contain"
            onClick={togglePlay}
            onTimeUpdate={handleTimeUpdate}
            onDurationChange={() => {
              if (videoRef.current?.duration) {
                const dur = videoRef.current.duration
                setDuration(dur)
                onDurationChange?.(lesson.id, Math.round(dur))
              }
            }}
            onEnded={handleEnded}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => setIsBuffering(false)}
          />
        ) : effectiveVideoUrl ? (
          <iframe
            src={
              effectiveVideoUrl.includes('watch?v=')
                ? effectiveVideoUrl.replace('watch?v=', 'embed/')
                : effectiveVideoUrl
            }
            title={lesson.title}
            className="aspect-video h-full w-full"
            allowFullScreen
          />
        ) : (
          <div className="flex h-full w-full select-none flex-col items-center justify-center space-y-3 p-6 text-center text-white/70">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-white/50 backdrop-blur-sm">
              <Play size={24} className="ml-0.5 opacity-50" />
            </div>
            <div className="max-w-sm space-y-1">
              <h4 className="text-sm font-bold text-white">{lesson.title}</h4>
              <p className="text-xs text-white/60">
                Bài giảng đang chuẩn bị nội dung video hoặc sử dụng tài liệu lý
                thuyết đính kèm bên dưới.
              </p>
            </div>
          </div>
        )}

        {isBuffering && !isMiniPlayer && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-[3px] border-white/20 border-t-[#ff0000]" />
          </div>
        )}

        {actionFeedback && !isMiniPlayer && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            <div className="flex items-center gap-2 rounded-full bg-black/75 px-5 py-2.5 text-white shadow-2xl backdrop-blur-md animate-in zoom-in-75 duration-100">
              {actionFeedback.type === 'play' && (
                <Play size={20} className="fill-white" />
              )}
              {actionFeedback.type === 'pause' && (
                <Pause size={20} className="fill-white" />
              )}
              {actionFeedback.type === 'forward' && <FastForward size={20} />}
              {actionFeedback.type === 'rewind' && <Rewind size={20} />}
              <span className="text-sm font-bold">{actionFeedback.text}</span>
            </div>
          </div>
        )}

        {showEndedScreen && !isMiniPlayer && (
          <PlayerEndscreen
            hasNextLesson={hasNextLesson}
            autoPlayNext={autoPlayNext}
            countdownSeconds={countdownSeconds}
            onReplay={() => {
              setShowEndedScreen(false)
              seekToTime(0)
              videoRef.current?.play()
              setIsPlaying(true)
            }}
            onCancelAutoPlay={() => {
              if (countdownIntervalRef.current)
                clearInterval(countdownIntervalRef.current)
              setAutoPlayNext(false)
            }}
            onNextLesson={() => {
              if (countdownIntervalRef.current)
                clearInterval(countdownIntervalRef.current)
              setShowEndedScreen(false)
              onNextLesson?.()
            }}
          />
        )}
      </div>

      <div
        aria-hidden={!isMiniPlayer}
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#171c36] to-[#1e1b4b] p-6 text-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMiniPlayer
            ? 'scale-100 opacity-100'
            : 'pointer-events-none scale-105 opacity-0'
        }`}
      >
        {resolvedThumb && (
          <Image
            src={resolvedThumb}
            alt=""
            fill
            unoptimized
            className="pointer-events-none scale-110 object-cover opacity-20 blur-2xl"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-indigo-950/40" />

        <div className="relative z-10 flex max-w-md flex-col items-center space-y-3">
          <div className="flex h-15 w-15 items-center justify-center rounded-2xl border border-indigo-400/35 bg-indigo-500/20 text-indigo-300 shadow-lg shadow-indigo-950/40 backdrop-blur-md">
            <Tv size={26} />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-indigo-200 backdrop-blur-md tabular-nums">
            <span
              className={`h-2 w-2 rounded-full ${
                miniState.isPlaying
                  ? 'animate-pulse bg-emerald-400'
                  : 'bg-amber-400'
              }`}
            />
            <span>
              {miniState.isPlaying ? 'Đang phát thu nhỏ' : 'Đang tạm dừng'} •{' '}
              {formatTime(miniState.currentTime)} /{' '}
              {formatTime(miniState.duration || duration)}
            </span>
          </div>

          <h4 className="text-base font-black tracking-tight text-white sm:text-lg">
            Bài giảng đang phát ở góc màn hình
          </h4>

          <p className="text-xs leading-relaxed text-slate-300/85">
            Bạn có thể tự do xem tài liệu, ghi chú hoặc làm bài tập trong khi
            bài giảng vẫn tiếp tục phát ở góc dưới bên phải.
          </p>

          <button
            type="button"
            onClick={handleRestoreFromPlaceholder}
            className="mt-1 inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-5 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/30 transition hover:scale-[1.03] hover:brightness-110 active:scale-95 cursor-pointer"
          >
            <Maximize2 size={14} />
            <span>Phóng to bài giảng trở lại</span>
          </button>
        </div>
      </div>

      {isDirectVideo && Boolean(effectiveVideoUrl) && !isMiniPlayer && (
        <PlayerControlsBar
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          bufferedPercent={bufferedPercent}
          volume={volume}
          isMuted={isMuted}
          playbackSpeed={playbackSpeed}
          isTheater={isTheater}
          isFullscreen={isFullscreen}
          autoPlayNext={autoPlayNext}
          showControls={showControls}
          showSettingsMenu={showSettingsMenu}
          hoverTime={hoverTime}
          hoverPosition={hoverPosition}
          isTrial={isTrial}
          hasNextLesson={hasNextLesson}
          hasPrevLesson={hasPrevLesson}
          progressBarRef={progressBarRef}
          onTogglePlay={togglePlay}
          onToggleMute={toggleMute}
          onVolumeChange={handleVolumeChange}
          onSeekRelative={seekRelative}
          onTimelineClick={handleTimelineClick}
          onTimelineMouseMove={handleTimelineMouseMove}
          onTimelineMouseLeave={() => {
            setHoverPosition(0)
            setHoverTime(null)
          }}
          onToggleSettings={() => setShowSettingsMenu(!showSettingsMenu)}
          onSpeedChange={handleSpeedChange}
          onToggleAutoPlay={() => setAutoPlayNext(!autoPlayNext)}
          onToggleTheater={() => setIsTheater(!isTheater)}
          onToggleFullscreen={toggleFullscreen}
          onTogglePip={togglePip}
          onToggleMiniPlayer={handleToggleMiniPlayer}
          onNextLesson={onNextLesson}
          onPrevLesson={onPrevLesson}
          onOpenShortcutsModal={() => setShowShortcutsModal(true)}
          onAddNoteAtTimestamp={() => onAddNoteAtTimestamp?.(currentTime)}
          onOpenCheckout={onOpenCheckout}
        />
      )}

      <PlayerShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
      />
    </div>
  )
}
