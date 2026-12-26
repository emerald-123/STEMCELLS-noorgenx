/** @type {import('next').NextConfig} */

// Two deployment targets share this config:
//  - GitHub Pages (live at stemcells.noorgenx.com): static export, selected by
//    STATIC_EXPORT=1 in .github/workflows/deploy.yml. The browser calls the
//    Cloud Run API directly using NEXT_PUBLIC_API_URL.
//  - Firebase App Hosting: SSR build with the /api rewrite below (no export).
const isStaticExport = process.env.STATIC_EXPORT === '1';

const nextConfig = {
  ...(isStaticExport ? { output: 'export', trailingSlash: true } : {}),
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Rewrites are not supported by a static export.
  ...(isStaticExport
    ? {}
    : {
        async rewrites() {
          const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
          return [
            {
              source: '/api/:path*',
              destination: `${backendUrl}/api/:path*`,
            },
          ];
        },
      }),
};

module.exports = nextConfig;
