// Khung tải trang mặc định của Next.js App Router giúp tránh màn hình trắng khi chuyển tuyến.
import { PageContentSkeleton } from '@/components/skeletons/page.skeleton'

export default function GlobalLoading() {
  return <PageContentSkeleton />
}
