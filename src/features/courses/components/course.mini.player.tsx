// Trình phát bài giảng thu nhỏ góc màn hình với thanh tua, âm lượng trực quan và chuyển cảnh mượt mà.
'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import {
  Maximize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { ElasticSlider } from '@/components/elastic.slider'
import { formatTime } from '@/features/courses/types/player.types'
import { resolveMediaUrl } from '@/utils/media.utils'
import type { Lesson } from '@/features/courses/types/course'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface CourseMiniPlayerProps {
  lesson: Lesson
  courseTitle?: string
  courseThumbnail?: string
  isPlaying: boolean
  currentTime: number
  duration: number
  volume: number
  isMuted: boolean
  isVisible?: boolean
  hasNextLesson?: boolean
  hasPrevLesson?: boolean
  onTogglePlay: () => void
  onToggleMute: () => void
  onVolumeChange: (vol: number) => void
  onSeek: (seconds: number) => void
  onNextLesson?: () => void
  onPrevLesson?: () => void
  onMaximize: () => void
  onClose: () => void
}

export function CourseMiniPlayer({
  lesson,
  courseTitle = 'LingoSphere Course',
  courseThumbnail,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isVisible = true,
  hasNextLesson = false,
  hasPrevLesson = false,
  onTogglePlay,
  onToggleMute,
  onVolumeChange,
  onSeek,
  onNextLesson,
  onPrevLesson,
  onMaximize,
  onClose,
}: CourseMiniPlayerProps) {
  useUiLanguage()
  const [isDraggingSeek, setIsDraggingSeek] = useState(false)
  const [dragSeekTime, setDragSeekTime] = useState<number | null>(null)
  const [isDraggingVolume, setIsDraggingVolume] = useState(false)
  const [imgError, setImgError] = useState(false)

  const thumbnail = useMemo(() => {
    const raw = courseThumbnail || ''
    if (!raw) return ''
    return resolveMediaUrl(raw)
  }, [courseThumbnail])

  const effectiveDuration = duration > 0 ? duration : 100
  const activeCurrentTime =
    isDraggingSeek && dragSeekTime !== null ? dragSeekTime : currentTime
  const remaining = Math.max(0, duration - activeCurrentTime)
  const volumePercent = isMuted ? 0 : Math.round(volume * 100)

  const VolumeIcon =
    volumePercent === 0 ? VolumeX : volumePercent <= 50 ? Volume1 : Volume2

  const handlePrev = () => {
    if (hasPrevLesson && onPrevLesson) {
      onPrevLesson()
    } else {
      onSeek(Math.max(0, currentTime - 10))
    }
  }

  const handleNext = () => {
    if (hasNextLesson && onNextLesson) {
      onNextLesson()
    } else {
      onSeek(Math.min(duration || 1000, currentTime + 10))
    }
  }

  return (
    <div
      role="region"
      aria-label="Mini course audio player"
      className={`fixed bottom-6 right-6 z-50 w-[460px] max-w-[calc(100vw-2rem)] origin-bottom-right select-none rounded-[28px] border border-white/12 bg-[#141421]/95 p-4.5 font-sans text-white shadow-[0_24px_64px_rgba(10,12,28,0.68)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isVisible
          ? 'translate-y-0 scale-100 opacity-100'
          : 'pointer-events-none translate-y-6 scale-95 opacity-0'
      }`}
    >
      <div className="flex items-stretch gap-4">
        <div
          className={`relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border bg-gradient-to-br from-indigo-950 to-slate-900 shadow-lg transition-all duration-300 sm:h-30 sm:w-30 ${
            isPlaying
              ? 'border-indigo-400/45 ring-2 ring-indigo-500/20'
              : 'border-white/10'
          }`}
        >
          {thumbnail && !imgError ? (
            <Image
              src={thumbnail}
              alt={lesson.title}
              fill
              unoptimized
              className="object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white/90">
              <Play size={28} className="ml-0.5 fill-white/90" />
            </div>
          )}

          {isPlaying && (
            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-lg border border-indigo-400/40 bg-black/75 px-2 py-0.5 text-[9.5px] font-extrabold text-indigo-300 backdrop-blur-xs">
              <span className="flex h-2.5 items-end gap-[2px]">
                <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-indigo-400" />
                <span className="h-2.5 w-[2px] animate-pulse rounded-full bg-sky-300 [animation-delay:150ms]" />
                <span className="h-2 w-[2px] animate-pulse rounded-full bg-indigo-400 [animation-delay:300ms]" />
              </span>
              <span>PLAY</span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 pr-1">
              <h4 className="truncate text-[15px] font-extrabold leading-snug tracking-tight text-white">
                {lesson.title}
              </h4>
              <p className="mt-0.5 truncate text-xs font-medium text-slate-400">
                {courseTitle}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onMaximize}
                className="flex h-7.5 w-7.5 items-center justify-center rounded-xl text-slate-300 transition hover:scale-105 hover:bg-white/12 hover:text-white active:scale-95 cursor-pointer"
                title={tUi('Phóng to trình phát')}
              >
                <Maximize2 size={14} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7.5 w-7.5 items-center justify-center rounded-xl text-slate-300 transition hover:scale-105 hover:bg-rose-500/20 hover:text-rose-300 active:scale-95 cursor-pointer"
                title={tUi('Đóng mini player')}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="my-1 w-full">
            <ElasticSlider
              value={activeCurrentTime}
              defaultValue={0}
              maxValue={effectiveDuration}
              startingValue={0}
              leftIcon={null}
              rightIcon={null}
              onChange={(val) => {
                setIsDraggingSeek(true)
                setDragSeekTime(val)
              }}
              onChangeEnd={(val) => {
                setIsDraggingSeek(false)
                setDragSeekTime(null)
                onSeek(val)
              }}
              formatValue={(val) => formatTime(val)}
              valuePosition="none"
              thickness={4.5}
              activeThickness={7.5}
              radius={999}
              trackColor="rgba(255,255,255,0.18)"
              rangeColor="#6366f1"
              thumb
              thumbColor="#ffffff"
              restOpacity={0.95}
              growOnHover
              wheel={false}
              jumpToClick
              ariaLabel={tUi('Thanh tua bài giảng')}
              className="w-full"
            />
            <div className="mt-0.5 flex items-center justify-between px-0.5 font-mono text-[11px] tabular-nums">
              <span
                className={
                  isDraggingSeek
                    ? 'font-bold text-indigo-300 transition-colors'
                    : 'text-slate-300'
                }
              >
                {formatTime(activeCurrentTime)}
              </span>
              <span className="text-slate-400">
                {duration > 0 ? `-${formatTime(remaining)}` : '0:00'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handlePrev}
                className="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-90 cursor-pointer"
                title={hasPrevLesson ? tUi('Bài trước') : tUi('Lùi 10 giây')}
              >
                <SkipBack size={17} strokeWidth={2.1} />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                className="flex h-10 w-12 items-center justify-center rounded-2xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-md shadow-indigo-600/30 transition hover:brightness-110 active:scale-95 cursor-pointer"
                title={isPlaying ? tUi('Tạm dừng') : tUi('Phát bài học')}
              >
                {isPlaying ? (
                  <Pause
                    size={18}
                    className="fill-white text-white"
                    strokeWidth={2.5}
                  />
                ) : (
                  <Play
                    size={18}
                    className="ml-0.5 fill-white text-white"
                    strokeWidth={2.5}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-90 cursor-pointer"
                title={hasNextLesson ? tUi('Bài tiếp theo') : tUi('Tiến 10 giây')}
              >
                <SkipForward size={17} strokeWidth={2.1} />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <ElasticSlider
                value={volumePercent}
                defaultValue={100}
                maxValue={100}
                startingValue={0}
                leftIcon={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleMute()
                    }}
                    className={`grid place-items-center transition-colors cursor-pointer ${
                      volumePercent === 0
                        ? 'text-rose-400 hover:text-rose-300'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title={volumePercent === 0 ? tUi('Bật âm thanh') : tUi('Tắt tiếng')}
                  >
                    <VolumeIcon size={16} strokeWidth={2} />
                  </button>
                }
                rightIcon={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onVolumeChange(1)
                    }}
                    className="grid place-items-center text-slate-400 transition-colors hover:text-white cursor-pointer"
                    title={tUi('Âm lượng tối đa')}
                  >
                    <span className="min-w-[28px] text-right font-mono text-[10px] font-bold tabular-nums">
                      {volumePercent}%
                    </span>
                  </button>
                }
                onChange={(val) => {
                  setIsDraggingVolume(true)
                  onVolumeChange(val / 100)
                }}
                onChangeEnd={(val) => {
                  setIsDraggingVolume(false)
                  onVolumeChange(val / 100)
                }}
                maxStretch={8}
                bounce={0.2}
                growOnHover
                wheel={false}
                orientation="horizontal"
                iconPlacement="outside"
                valuePosition="none"
                thickness={4}
                activeThickness={6.5}
                radius={999}
                restOpacity={isDraggingVolume ? 1 : 0.9}
                trackColor="rgba(255,255,255,0.18)"
                rangeColor={volumePercent === 0 ? '#f43f5e' : '#ffffff'}
                iconColor="rgba(255,255,255,0.85)"
                thumb
                thumbColor="#ffffff"
                jumpToClick
                ariaLabel={tUi('Thanh âm lượng')}
                className="w-36 sm:w-40"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
