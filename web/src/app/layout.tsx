import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import "@/styles/base.css";
import "@/styles/public.css";
import "@/styles/tokens.css";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import PublicRouteMotion from "@/components/layout/PublicRouteMotion";
import WhatsAppFab from "@/components/layout/WhatsAppFab";

const SITE_TITLE = "BPR Gunung Rizki — Tabungan, Deposito, dan Kredit";
const SITE_DESCRIPTION =
  "BPR Gunung Rizki: tabungan, deposito berjangka, dan kredit. Terdaftar dan diawasi OJK, simpanan dijamin LPS. Lihat produk, kabar terbaru, dan cara menghubungi customer service.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001",
  ),
  title: {
    default: SITE_TITLE,
    template: "%s | BPR Gunung Rizki",
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "BPR Gunung Rizki",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111b16" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <Script id="theme-preference" strategy="beforeInteractive">
          {`try { const theme = localStorage.getItem("rz-theme"); if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme; } catch {}`}
        </Script>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,200..900&family=DM+Mono:wght@300;400&family=Plus+Jakarta+Sans:wght@200..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="gr-site">
        <a className="gr-skip" href="#main">
          Lewati ke konten utama
        </a>
        <Header />
        <main id="main">
          <PublicRouteMotion>{children}</PublicRouteMotion>
        </main>
        <Footer />
        <WhatsAppFab />
      </body>
    </html>
  );
}
