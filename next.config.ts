// Cấu hình Next.js cho frontend-web hỗ trợ remote patterns, phiên bản ứng dụng và rewrites tới API Gateway.
import type { NextConfig } from 'next'
import packageJson from './package.json'

const nextConfig: NextConfig = {
  agentRules: false,
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: '*.r2.dev' },
      { protocol: 'https', hostname: 'assets.lingosphere.online' },
      { protocol: 'https', hostname: 'cdn.lingosphere.online' },
    ],
  },
  async rewrites() {
    const rawApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL
    if (!rawApiBaseUrl) return []
    const apiBaseUrl = rawApiBaseUrl.replace(/\/+$/, '')
    return [
      {
        source: '/api/:path*',
        destination: `${apiBaseUrl}/api/:path*`,
      },
      {
        source: '/media/:path*',
        destination: `${apiBaseUrl}/media/:path*`,
      },
    ]
  },
}

export default nextConfig
