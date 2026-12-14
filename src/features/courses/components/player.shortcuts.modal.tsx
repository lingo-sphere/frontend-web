// Modal huong dan phim tat dieu khien video bai hoc.
'use client'

import { Keyboard, X } from 'lucide-react'
import { tUi } from '@/i18n/ui.text'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface PlayerShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
}

const SHORTCUT_ITEMS = [
  { key: 'Space / K', get desc() { return tUi('Phát / Tạm dừng video') } },
  { key: '← / J', get desc() { return tUi('Tua lùi 10 giây') } },
  { key: '→ / L', get desc() { return tUi('Tua tiến 10 giây') } },
  { key: '↑', get desc() { return tUi('Tăng âm lượng 10%') } },
  { key: '↓', get desc() { return tUi('Giảm âm lượng 10%') } },
  { key: 'M', get desc() { return tUi('Tắt / Bật tiếng') } },
  { key: 'F', get desc() { return tUi('Toàn màn hình') } },
  { key: 'T', get desc() { return tUi('Chế độ rạp chiếu') } },
  { key: 'P', get desc() { return tUi('Hình trong hình (PiP)') } },
  { key: 'N', get desc() { return tUi('Tạo ghi chú nhanh') } },
]

export function PlayerShortcutsModal({ isOpen, onClose }: PlayerShortcutsModalProps) {
  if (!isOpen) return null

  return (
    <ViewportOverlay
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150"
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-[#0f0f0f] border border-white/10 p-5 shadow-2xl text-white space-y-4"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Keyboard className="text-[#ff0000]" size={18} />
            <span>{tUi('Phím tắt điều khiển Video')}</span>
          </h4>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {SHORTCUT_ITEMS.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5"
            >
              <span className="text-zinc-300">{item.desc}</span>
              <span className="font-mono font-bold text-[#ff0000] bg-[#ff0000]/10 px-1.5 py-0.5 rounded text-[11px]">
                {item.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </ViewportOverlay>
  )
}
