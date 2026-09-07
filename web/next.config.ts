import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "3000",
        pathname: "/uploads/**",
      },
    ],
  },
  async redirects() {
    return [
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
