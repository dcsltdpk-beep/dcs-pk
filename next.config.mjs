/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  swcMinify: true,
  experimental: {
    serverComponentsExternalPackages: ['mongoose'],
    optimizePackageImports: ['lucide-react', 'react-icons'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
      {
        source: '/(images|assets)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/(logo.png|og-image.png|favicon.ico|icon.png|apple-icon.png|bg.jpg|nameplate-real-life.jpg)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/uploads/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, stale-while-revalidate=86400' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/services/cloud-devops',
        destination: '/services/cloud-devops-solutions',
        permanent: true,
      },
      {
        source: '/services/it-support',
        destination: '/services/domain-hosting-it-support',
        permanent: true,
      },
      {
        source: '/courses/ai-automation-agents',
        destination: '/courses/ai-automation',
        permanent: true,
      },
      {
        source: '/courses/video-editing',
        destination: '/courses/video-editing-graphic-design',
        permanent: true,
      },
      {
        source: '/courses/graphic-design',
        destination: '/courses/video-editing-graphic-design',
        permanent: true,
      },
      {
        source: '/courses/web-dev',
        destination: '/courses/web-development',
        permanent: true,
      },
      {
        source: '/academy',
        destination: '/courses',
        permanent: true,
      },
      {
        source: '/courses/computer-basics-office',
        destination: '/courses/computer-basics',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
