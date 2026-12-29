import type { NextConfig } from "next";

const publicApiUrl = new URL(
  process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? "http://localhost:3000/api",
);

// Header keamanan untuk semua halaman. Sengaja tanpa CSP berbasis sumber (script/img/frame)
// agar peta, PDF, dan formulir dari Page Builder tidak terblokir; yang dipasang hanya
// arahan yang aman untuk semua isi.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
  },
  // HSTS hanya di produksi (HTTPS); di lokal akan "mengunci" localhost ke HTTPS.
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.1.44"],
  images: {
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: publicApiUrl.protocol.slice(0, -1) as "http" | "https",
        hostname: publicApiUrl.hostname,
        port: publicApiUrl.port,
        pathname: "/uploads/**",
      },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      {
        source: "/:year(\\d{4})/:month(\\d{2})/:slug",
        destination: "/artikel/:slug",
        permanent: true,
      },
      {
        source: "/artikel",
        has: [{ type: "query", key: "kategori", value: "(?<slug>.*)" }],
        destination: "/artikel/kategori/:slug",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
