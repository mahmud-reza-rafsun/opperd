import type { NextConfig } from "next";

const backendUrl =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://opperd-server-one.vercel.app"
    : "http://localhost:5000");

const nextConfig: NextConfig = {
  // Auth/notification Next serverless proxy diye na giye edge rewrite-e
  // soja backend-e jay — ekta cold-start hop kome, login fast hoy.
  // Cookie backend thekei ashe, opperd.com domain-ei set hoy.
  async rewrites() {
    return {
      beforeFiles: [
        {
          source:
            "/api/auth/:action(login|register|google-login|verify-email|resend-otp|forget-password|reset-password|logout)",
          destination: `${backendUrl}/api/v1/auth/:action`,
        },
        {
          source: "/api/notifications",
          destination: `${backendUrl}/api/v1/notifications?limit=20`,
        },
        {
          source: "/api/notifications/:path*",
          destination: `${backendUrl}/api/v1/notifications/:path*`,
        },
        {
          // Like/view/recommended client theke same-origin-e backend-e jay
          source: "/api/products/:path*",
          destination: `${backendUrl}/api/v1/products/:path*`,
        },
        {
          source: "/api/health",
          destination: `${backendUrl}/health`,
        },
      ],
    };
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  experimental: {
    // Boro icon/animation package theke shudhu used ongsho bundle-e jabe
    optimizePackageImports: ["lucide-react", "react-icons", "motion"],
    serverActions: {
      // Sell page image upload: 6 ta image x 5MB porjonto server action diye jay
      bodySizeLimit: "32mb",
    },
  },
  images: {
    // AVIF/WebP: eki chobi onek chhoto, mobile-e instant feel.
    // minimumCacheTTL barale optimized chobi CDN-e beshi din thake,
    // prottek visitor-er jonno abar optimize korte hoy na.
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 480, 640, 768, 1024, 1280, 1600],
    imageSizes: [64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
