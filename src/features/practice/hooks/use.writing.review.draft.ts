'use client'

import { useCallback, useState, useSyncExternalStore } from 'react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  WRITING_DRAFT_EVENT,
  getWritingDraftLimit,
  recordWritingDraftMeta,
  removeWritingDraftMeta,
} from '@/features/practice/lib/writing-drafts'

/** Device-local draft, scoped by account and review session. Never store tokens or answers from another account. */
export function useWritingReviewDraft(key: string | null) {
 const [storageFailed,setStorageFailed] = useState(false)
 const subscribe = useCallback((callback: () => void) => {
  window.addEventListener('storage',callback); window.addEventListener(WRITING_DRAFT_EVENT,callback)
  return () => { window.removeEventListener('storage',callback);window.removeEventListener(WRITING_DRAFT_EVENT,callback) }
 },[])
 const getSnapshot = useCallback(() => { if(!key) return '';try{return localStorage.getItem(key) || ''}catch{return ''} },[key])
 const content = useSyncExternalStore(subscribe,getSnapshot,()=>'')
 const save = useCallback((value: string) => {
  if(!key) return true
  try{
   if (value.trim()) {
    localStorage.setItem(key,value)
    recordWritingDraftMeta(key, getWritingDraftLimit(useAuthStore.getState().user))
   } else {
    removeWritingDraftMeta(key)
   }
   window.dispatchEvent(new Event(WRITING_DRAFT_EVENT))
   setStorageFailed(false)
   return true
  }
  catch{setStorageFailed(true);return false}
 },[key])
 const clear = useCallback(() => {if(!key)return;try{removeWritingDraftMeta(key)}catch{/* Keep the successful submission usable even when storage is unavailable. */}},[key])
 return {content,save,clear,storageFailed}
}
