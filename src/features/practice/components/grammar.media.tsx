// Hiển thị tệp đính kèm đa phương tiện của câu hỏi ngữ pháp.
'use client'
import { useEffect, useState } from 'react'
import { api } from '@/services/api.client'
import { resolveMediaUrl } from '@/utils/media.utils'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function GrammarMedia({ id }: { id: string }) {
  useUiLanguage()
  const [media, setMedia] = useState<{ url: string; kind: string } | null>(null)
  const [failed, setFailed] = useState(false), [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    api.get<{ storage_key?: string; file_path?: string; content_type?: string; mime_type?: string }>('/media/files/' + id).then(file => {
      const url = resolveMediaUrl(file.storage_key || file.file_path || '')
      const kind = file.content_type || file.mime_type?.split('/')[0].toUpperCase() || ''
      if (active) { setMedia(url ? { url, kind } : null); setFailed(!url || !['IMAGE', 'AUDIO', 'VIDEO'].includes(kind)) }
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [id, retry])
  if (failed) return <div role="alert">{tUi('Không tải được tệp đính kèm.')} <button type="button" className="underline" onClick={() => { setFailed(false); setMedia(null); setRetry(v => v + 1) }}>{tUi('Thử lại')}</button></div>
  if (!media) return <p role="status">{tUi('Đang tải tệp đính kèm…')}</p>
  if (media.kind === 'AUDIO') return <div className="max-w-xl py-2"><CustomAudioPlayer key={retry} src={media.url} onError={() => setFailed(true)} /></div>
  if (media.kind === 'VIDEO') return <video key={retry} controls preload="metadata" src={media.url} onError={() => setFailed(true)} className="max-h-96 w-full" />
  return <img key={retry} src={media.url} alt={tUi('Hình minh họa câu hỏi')} onError={() => setFailed(true)} className="max-h-96 w-full object-contain" />
}
