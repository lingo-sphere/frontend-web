// Quản lý lựa chọn khóa học và tổng tiền của riêng các khóa được chọn trong giỏ hàng.
'use client'

import { useState } from 'react'
import type { CartItem } from '@/features/cart/types/cart'

export function useCartSelection(items: CartItem[], userId?: string) {
  const [selection, setSelection] = useState<{ userId?: string; ids: string[] }>({ userId, ids: [] })
  const selectedIds = selection.userId === userId ? selection.ids : []
  const selectedItems = items.filter(item => selectedIds.includes(item.course_id))
  const allSelected = items.length > 0 && selectedItems.length === items.length
  const originalTotal = selectedItems.reduce((sum, item) => sum + item.price, 0)
  const finalTotal = selectedItems.reduce((sum, item) => {
    const discount = item.discount_price
    return sum + (discount && discount > 0 && discount < item.price ? discount : item.price)
  }, 0)

  const toggleItem = (courseId: string) => {
    setSelection(previous => {
      const ids = previous.userId === userId ? previous.ids : []
      return { userId, ids: ids.includes(courseId) ? ids.filter(id => id !== courseId) : [...ids, courseId] }
    })
  }

  const toggleAll = () => setSelection({ userId, ids: allSelected ? [] : items.map(item => item.course_id) })

  return { selectedItems, allSelected, toggleItem, toggleAll, originalTotal, finalTotal, savings: originalTotal - finalTotal }
}
