// Component hiển thị thông báo trạng thái 403, 404, 500 sử dụng Ant Design Result cho toàn bộ web.
'use client'

import React from 'react'
import { Result, Button } from 'antd'
import Link from 'next/link'
import { useLanguage } from '@/hooks/use.language'

export interface AppResultProps {
  status: '403' | '404' | '500' | 'error' | 'warning'
  title?: React.ReactNode
  subTitle?: React.ReactNode
  backUrl?: string
  backText?: string
  onBack?: () => void
  extra?: React.ReactNode
}

export function AppResult({
  status,
  title,
  subTitle,
  backUrl = '/home',
  backText,
  onBack,
  extra,
}: AppResultProps) {
  const { isVietnamese: isVi } = useLanguage()
  const resolvedBackText = backText ?? (isVi ? 'Về Trang Chủ' : 'Back Home')

  const defaultTitle =
    status === '403'
      ? '403'
      : status === '404'
        ? '404'
        : status === '500'
          ? '500'
          : isVi
            ? 'Thông báo'
            : 'Notice'

  const defaultSubTitle =
    status === '403'
      ? isVi
        ? 'Xin lỗi, bạn không có quyền truy cập vào nội dung này.'
        : 'Sorry, you are not authorized to access this content.'
      : status === '404'
        ? isVi
          ? 'Xin lỗi, nội dung bạn tìm kiếm không tồn tại hoặc đã được chuyển đi.'
          : 'Sorry, the content you are looking for does not exist or has been moved.'
        : status === '500'
          ? isVi
            ? 'Đã xảy ra sự cố trong quá trình xử lý yêu cầu.'
            : 'Something went wrong while processing your request.'
          : undefined

  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center p-4" suppressHydrationWarning>
      <Result
        status={status}
        title={title || defaultTitle}
        subTitle={subTitle || defaultSubTitle}
        extra={
          extra || (
            onBack ? (
              <Button type="primary" size="large" className="font-semibold" onClick={onBack}>
                {resolvedBackText}
              </Button>
            ) : (
              <Link href={backUrl}>
                <Button type="primary" size="large" className="font-semibold">
                  {resolvedBackText}
                </Button>
              </Link>
            )
          )
        }
      />
    </div>
  )
}
