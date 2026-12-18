// Component hiển thị chi tiết một tin nhắn trong widget chat cộng đồng, căn phải cho tin nhắn của người dùng hiện tại.
'use client'

import NextImage from 'next/image'
import { Image } from 'antd'
import {
  Pin,
  PinOff,
  Shield,
  Smile,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import type { ChatMessage } from '@/features/community/types/community.types'
import { formatRelativeTime } from '@/lib/format'
import {
  IMAGE_FALLBACK_PLACEHOLDER,
  resolveMediaUrl,
} from '@/utils/media.utils'
import { tUi } from '@/i18n/ui.text'

const QUICK_EMOJIS = ['👍', '❤️', '😆', '😲', '😭', '😡']

interface CommunityChatMessageItemProps {
  msg: ChatMessage
  currentUserId?: string
  nowMs?: number
  isAuthenticated: boolean
  isPrivileged: boolean
  canPin: boolean
  activeEmojiPicker: string | null
  dismissedEmojiBarMsgId: string | null
  onSetActiveEmojiPicker: (msgId: string | null) => void
  onSetDismissedEmojiBarMsgId: (msgId: string | null) => void
  onReact: (messageId: string, emoji: string, action: 'add' | 'remove') => void
  onPin: (messageId: string) => void
  onUnpin: (messageId: string) => void
  onDelete: (messageId: string) => void
  onSelectReactionsModal: (messageId: string) => void
}

export function CommunityChatMessageItem({
  msg,
  currentUserId,
  nowMs,
  isAuthenticated,
  isPrivileged,
  canPin,
  activeEmojiPicker,
  dismissedEmojiBarMsgId,
  onSetActiveEmojiPicker,
  onSetDismissedEmojiBarMsgId,
  onReact,
  onPin,
  onUnpin,
  onDelete,
  onSelectReactionsModal,
}: CommunityChatMessageItemProps) {
  const isMe = Boolean(currentUserId && currentUserId === msg.sender_id)
  const canDelete = isMe || isPrivileged
  const hasTextContent = Boolean(msg.content && msg.content.trim().length > 0)
  const hasAttachments = Boolean(msg.attachments && msg.attachments.length > 0)

  const validReactions = (msg.reactions || []).filter((r) => r.count > 0)
  const totalReactionCount = validReactions.reduce((sum, r) => sum + r.count, 0)
  const topReactions = [...validReactions]
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
  const userReactions = validReactions.filter((r) =>
    currentUserId ? r.user_ids?.includes(currentUserId) : false,
  )

  return (
    <div
      onMouseLeave={() => {
        if (dismissedEmojiBarMsgId === msg._id) {
          onSetDismissedEmojiBarMsgId(null)
        }
      }}
      className={`group relative flex items-start gap-2.5 rounded-2xl px-2 py-1.5 transition-colors hover:bg-black/[0.025] dark:hover:bg-white/[0.035] animate-in fade-in slide-in-from-bottom-1 duration-200 ${
        isMe ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      <div className="relative shrink-0">
        <div
          className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border font-bold ${
            isMe
              ? 'border-primary/40 bg-primary/10 text-primary dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
              : 'border-border bg-surface-subtle text-text-primary dark:border-white/20'
          }`}
        >
          {msg.sender_avatar ? (
            <NextImage
              src={resolveMediaUrl(msg.sender_avatar)}
              alt={msg.sender_name}
              width={36}
              height={36}
              className="h-full w-full object-cover"
              unoptimized
            />
          ) : (
            <span>{(msg.sender_name || '?').charAt(0).toUpperCase()}</span>
          )}
        </div>
        {(msg.sender_badge === 'ADMIN' || msg.sender_badge === 'PRO') && <span
          className={`absolute -bottom-1 rounded-full border border-blue-200 bg-blue-50 px-1 py-0.2 text-[8px] font-bold text-blue-600 shadow-2xs dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300 ${
            isMe ? '-left-1' : '-right-1'
          }`}
        >
          {msg.sender_badge === 'ADMIN' ? 'ADMIN' : 'PRO'}
        </span>}
      </div>

      <div
        className={`flex min-w-0 flex-1 flex-col ${
          isMe ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={`flex w-full items-center gap-1.5 ${
            isMe ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <span
            className={`truncate text-xs font-bold ${
              isMe ? 'text-primary dark:text-indigo-300' : 'text-text-primary'
            }`}
          >
            {msg.sender_name}
          </span>
          {msg.sender_role === 'ADMIN' && (
            <span title={tUi('Quản trị viên')}>
              <Shield className="h-3 w-3 fill-amber-500 text-amber-500" />
            </span>
          )}
          {msg.sender_badge === 'PRO' && (
            <span title={tUi('Thành viên PRO')}>
              <Star className="h-3 w-3 fill-indigo-500 text-indigo-500" />
            </span>
          )}
          <span className="shrink-0 text-[10px] text-text-tertiary">
            {formatRelativeTime(msg.created_at, undefined, nowMs)}
          </span>

          <div
            className={`flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 ${
              isMe ? 'mr-auto' : 'ml-auto'
            }`}
          >
            {!msg.is_deleted && isAuthenticated && (
              <div
                className="relative group/emoji"
                onMouseLeave={() => {
                  if (dismissedEmojiBarMsgId === msg._id) {
                    onSetDismissedEmojiBarMsgId(null)
                  }
                }}
              >
                <button
                  type="button"
                  title={tUi('Thả cảm xúc')}
                  onClick={() =>
                    onSetActiveEmojiPicker(
                      activeEmojiPicker === msg._id ? null : msg._id,
                    )
                  }
                  className="rounded p-1 text-text-tertiary transition-colors hover:bg-surface-hover hover:text-text-primary cursor-pointer"
                >
                  <Smile className="h-3.5 w-3.5" />
                </button>

                {dismissedEmojiBarMsgId !== msg._id && (
                  <div
                    className={`absolute bottom-full z-30 mb-1 items-center gap-1 rounded-full border border-border/90 bg-surface/98 px-2 py-0.5 shadow-lg shadow-black/10 backdrop-blur-md transition-all duration-150 animate-in fade-in zoom-in-95 dark:border-white/20 dark:bg-[#1a2626]/98 dark:shadow-black/40 ${
                      isMe ? 'left-0' : 'right-0'
                    } ${
                      activeEmojiPicker === msg._id
                        ? 'flex'
                        : 'hidden group-hover/emoji:flex'
                    }`}
                  >
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onReact(msg._id, emoji, 'add')
                          onSetActiveEmojiPicker(null)
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-sm transition-transform hover:scale-135 hover:bg-surface-hover dark:hover:bg-white/10 cursor-pointer"
                      >
                        {emoji}
                      </button>
                    ))}
                    <div className="mx-0.5 h-3 w-[1px] bg-border dark:bg-white/20" />
                    <button
                      type="button"
                      title={tUi('Đóng')}
                      onClick={(e) => {
                        e.stopPropagation()
                        onSetActiveEmojiPicker(null)
                        onSetDismissedEmojiBarMsgId(msg._id)
                      }}
                      className="flex h-5 w-5 items-center justify-center rounded-full text-text-tertiary transition-colors hover:bg-surface-hover hover:text-text-primary dark:hover:bg-white/10 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {canPin && !msg.is_deleted && (
              <button
                type="button"
                title={msg.is_pinned ? tUi('Bỏ ghim tin nhắn') : tUi('Ghim tin nhắn')}
                onClick={() =>
                  msg.is_pinned ? onUnpin(msg._id) : onPin(msg._id)
                }
                className={`rounded p-1 transition-colors cursor-pointer ${
                  msg.is_pinned
                    ? 'text-amber-600 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/50'
                    : 'text-text-tertiary hover:bg-surface-hover hover:text-primary'
                }`}
              >
                {msg.is_pinned ? (
                  <PinOff className="h-3.5 w-3.5" />
                ) : (
                  <Pin className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            {canDelete && !msg.is_deleted && (
              <button
                type="button"
                title={tUi('Xóa tin nhắn')}
                onClick={() => onDelete(msg._id)}
                className="rounded p-1 text-text-tertiary transition-colors hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {msg.reply_to && !msg.is_deleted && (
          <div
            className={`mt-1 max-w-[88%] rounded-xl border border-border/40 bg-surface-subtle/80 px-2.5 py-1 text-[11px] text-text-secondary dark:border-white/5 dark:bg-black/25 ${
              isMe
                ? 'border-r-2 border-r-primary text-right'
                : 'border-l-2 border-l-primary text-left'
            }`}
          >
            <span className="font-semibold text-text-primary">
              {msg.reply_to.sender_name}:{' '}
            </span>
            <span>{msg.reply_to.content}</span>
          </div>
        )}

        {msg.is_deleted ? (
          <p className="mt-1 rounded-xl border border-border/50 bg-surface-subtle/60 px-3 py-1.5 text-xs italic text-text-tertiary">
            {tUi('[Tin nhắn đã bị thu hồi]')}
          </p>
        ) : (
          <div
            className={`mt-1 flex max-w-[88%] flex-col ${
              isMe ? 'items-end' : 'items-start'
            }`}
          >
            {hasTextContent && (
              <div
                className={`break-words px-3 py-2 text-xs leading-relaxed shadow-2xs ${
                  isMe
                    ? 'rounded-2xl rounded-tr-sm bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-indigo-600/20'
                    : 'rounded-2xl rounded-tl-sm border border-border/70 bg-surface-subtle/90 text-text-primary dark:border-white/10 dark:bg-white/[0.06]'
                }`}
              >
                {msg.content}
              </div>
            )}

            {hasAttachments && msg.attachments && (
              <div
                className={`flex flex-wrap gap-1.5 ${
                  hasTextContent ? 'mt-1.5' : ''
                } ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <Image.PreviewGroup>
                  {msg.attachments.map((url, i) => (
                    <div
                      key={i}
                      className={`inline-block overflow-hidden rounded-2xl border shadow-2xs ${
                        isMe
                          ? 'border-primary/25 bg-primary/5 dark:border-indigo-400/25'
                          : 'border-border bg-surface-subtle dark:border-white/15 dark:bg-black/40'
                      }`}
                    >
                      <Image
                        src={resolveMediaUrl(url)}
                        fallback={IMAGE_FALLBACK_PLACEHOLDER}
                        alt="attachment"
                        style={{
                          maxHeight: 150,
                          maxWidth: 180,
                          width: 'auto',
                          height: 'auto',
                          objectFit: 'contain',
                          display: 'block',
                        }}
                        className="cursor-pointer transition-opacity hover:opacity-95"
                      />
                    </div>
                  ))}
                </Image.PreviewGroup>
              </div>
            )}

            {totalReactionCount > 0 && (
              <div
                className={`mt-1.5 flex items-center gap-1.5 ${
                  isMe ? 'justify-end' : 'justify-start'
                }`}
              >
                <button
                  type="button"
                  title={tUi('Xem danh sách người thả biểu cảm')}
                  onClick={() => onSelectReactionsModal(msg._id)}
                  className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface px-2 py-0.5 shadow-2xs transition-all hover:bg-surface-hover dark:border-white/15 dark:bg-[#1a2626] dark:hover:bg-white/10 cursor-pointer"
                >
                  <div className="flex items-center -space-x-1 text-xs">
                    {topReactions.map((r) => (
                      <span
                        key={r.emoji}
                        className="inline-block transition-transform hover:scale-125"
                      >
                        {r.emoji}
                      </span>
                    ))}
                  </div>
                  <span className="ml-0.5 text-[11px] font-semibold text-text-secondary dark:text-text-primary">
                    {totalReactionCount}
                  </span>
                </button>

                {userReactions.map((ur) => (
                  <button
                    key={ur.emoji}
                    type="button"
                    title={tUi('Thả thêm {{v0}}', { v0: ur.emoji })}
                    onClick={() => onReact(msg._id, ur.emoji, 'add')}
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-rose-200 bg-rose-50/80 text-xs shadow-2xs transition-transform hover:scale-110 dark:border-rose-400/40 dark:bg-rose-950/40 cursor-pointer"
                  >
                    {ur.emoji}
                  </button>
                ))}
              </div>
            )}

            {msg.is_pinned && (
              <div className="mt-1 inline-flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-600 dark:text-amber-300">
                <Pin className="h-2.5 w-2.5 fill-amber-500 text-amber-600 dark:text-amber-400" />
                <span>{tUi('Đã ghim')}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
