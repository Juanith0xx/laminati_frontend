/** @type {import('next').NextConfig} */

import {
  seoRedirects,
} from "./seo-redirects.mjs";

const API_PROXY_TARGET =
  process.env.API_PROXY_TARGET ||
  "https://laminatibackend-production.up.railway.app";

const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value:
      "camera=(self), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig = {
  reactCompiler: true,

  poweredByHeader: false,

  compress: true,

  images: {
    formats: [
      "image/avif",
      "image/webp",
    ],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname:
          "contained-rack-ctv164ff-h.t3.storageapi.dev",
        pathname: "/products/**",
      },
      {
        protocol: "https",
        hostname:
          "contained-rack-ctv164ff-h.t3.storageapi.dev",
        pathname: "/projects/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-1600566753086-00f18fb6b3ea",
      },
    ],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },

  async redirects() {
    return seoRedirects;
  },

  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          `${API_PROXY_TARGET}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
