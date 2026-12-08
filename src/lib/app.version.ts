// Đọc thông tin tên ứng dụng và phiên bản Web thực tế từ cấu hình build.
import { SITE_CONFIG } from '@/config/site.config'

export interface WebAppVersionInfo {
  name: string
  version: string | null
  environment: string
}

export function getWebAppVersion(): WebAppVersionInfo {
  const rawVersion = process.env.NEXT_PUBLIC_APP_VERSION?.trim() || null
  const environment = process.env.NODE_ENV || 'production'
  return {
    name: `${SITE_CONFIG.name} Web`,
    version: rawVersion,
    environment,
  }
}
