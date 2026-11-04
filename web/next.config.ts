import type { NextConfig } from "next";

const apiUrl = new URL(process.env.API_URL ?? "http://localhost:3000/api");

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.44"],
  images: {
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: apiUrl.protocol.slice(0, -1) as "http" | "https",
        hostname: apiUrl.hostname,
        port: apiUrl.port,
        pathname: "/uploads/**",
      },
    ],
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
