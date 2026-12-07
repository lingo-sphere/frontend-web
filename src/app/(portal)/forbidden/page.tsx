// Trang điều hướng /forbidden hiển thị thông báo 403 không có quyền truy cập.
'use client'

import { AppResult } from '@/components/status/app.result'
import { useLanguage } from '@/hooks/use.language'

export default function ForbiddenRoutePage() {
  const { isVietnamese: isVi } = useLanguage()

  return (
    <main className="flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center px-4 py-16">
      <AppResult
        status="403"
        title="403"
        subTitle={
          isVi
            ? 'Xin lỗi, bạn không có quyền truy cập vào trang hoặc tài nguyên này.'
            : 'Sorry, you are not authorized to access this page or resource.'
        }
        backUrl="/home"
        backText={isVi ? 'Về Trang Chủ' : 'Back Home'}
      />
    </main>
  )
}
