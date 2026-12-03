import { useEffect, useState } from 'react'

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels))
  const sampleRate = buffer.sampleRate
  const numSamples = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numSamples * blockAlign
  const headerSize = 44
  const arrayBuffer = new ArrayBuffer(headerSize + dataSize)
  const view = new DataView(arrayBuffer)

  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  const channels: Float32Array[] = []
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch))
  }

  let offset = headerSize
  for (let i = 0; i < numSamples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]))
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true,
      )
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

function shouldDecodeToSeekableWav(src: string): boolean {
  if (!src) return false
  const lower = src.toLowerCase()
  return (
    lower.startsWith('blob:') ||
    lower.startsWith('data:audio/webm') ||
    lower.startsWith('data:audio/ogg') ||
    /\.(webm|ogg)(?:$|[?#])/i.test(lower)
  )
}

export async function convertAudioUrlToSeekableWav(
  src: string,
): Promise<string | null> {
  try {
    const response = await fetch(src)
    if (!response.ok) return null
    const arrayBuffer = await response.arrayBuffer()
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return null

    const audioCtx = new AudioCtx()
    try {
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0))
      const wavBlob = encodeWavFromAudioBuffer(audioBuffer)
      return URL.createObjectURL(wavBlob)
    } finally {
      await audioCtx.close().catch(() => {})
    }
  } catch {
    return null
  }
}

/**
 * Forces HTMLAudioElement to compute finite duration when WebM/streaming metadata
 * reports `Infinity` (e.g. MediaRecorder recordings without Duration/Cues headers).
 */
export function fixInfinityDuration(audio: HTMLAudioElement): void {
  if (!audio || Number.isFinite(audio.duration)) return
  const handleTimeUpdate = () => {
    audio.removeEventListener('timeupdate', handleTimeUpdate)
    audio.currentTime = 0
  }
  audio.addEventListener('timeupdate', handleTimeUpdate)
  try {
    audio.currentTime = 1e101
  } catch {
    audio.removeEventListener('timeupdate', handleTimeUpdate)
  }
}

/**
 * Converts MediaRecorder/WebM/Ogg URLs (or blob URLs) into a seekable WAV blob URL
 * so total duration, smooth progress updates, and click/drag seeking work reliably.
 * Regular MP3/WAV HTTP URLs pass through immediately without re-encoding.
 */
export function useSeekableAudioSrc(rawSrc?: string | null): string {
  const normalized = rawSrc?.trim() ?? ''
  const [resolvedSrc, setResolvedSrc] = useState<string>(normalized)

  useEffect(() => {
    if (!normalized) {
      setResolvedSrc('')
      return
    }

    if (!shouldDecodeToSeekableWav(normalized)) {
      setResolvedSrc(normalized)
      return
    }

    let cancelled = false
    let objectUrlToRevoke: string | null = null

    setResolvedSrc(normalized)

    void convertAudioUrlToSeekableWav(normalized).then((wavUrl) => {
      if (cancelled) {
        if (wavUrl) URL.revokeObjectURL(wavUrl)
        return
      }
      if (wavUrl) {
        objectUrlToRevoke = wavUrl
        setResolvedSrc(wavUrl)
      }
    })

    return () => {
      cancelled = true
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke)
      }
    }
  }, [normalized])

  return resolvedSrc
}
