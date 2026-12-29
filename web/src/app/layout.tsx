import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "lenis/dist/lenis.css";
import "@/styles/base.css";
import "@/styles/public.css";
import "@/styles/tokens.css";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import PublicRouteMotion from "@/components/layout/PublicRouteMotion";
import SmoothScrollRoot from "@/components/layout/SmoothScrollRoot";
import WhatsAppFab from "@/components/layout/WhatsAppFab";
import Announcements from "@/components/announcements/Announcements";
import JsonLd from "@/components/seo/JsonLd";
import { organizationJsonLd } from "@/lib/seo";
import { getSiteSettings } from "@/lib/api";
import { shareImages } from "@/lib/site-settings";

const SITE_TITLE = "BPR Gunung Rizki — Tabungan, Deposito, dan Kredit";
const SITE_DESCRIPTION =
  "BPR Gunung Rizki: tabungan, deposito berjangka, dan kredit. Terdaftar dan diawasi OJK, simpanan dijamin LPS. Lihat produk, kabar terbaru, dan cara menghubungi customer service.";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const description = settings?.siteDescription?.trim() || SITE_DESCRIPTION;
  const images = await shareImages();

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001",
    ),
    title: {
      default: SITE_TITLE,
      template: "%s | BPR Gunung Rizki",
    },
    description,
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: "BPR Gunung Rizki",
      title: SITE_TITLE,
      description,
      images,
    },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title: SITE_TITLE,
      description,
      images: images.map((image) => image.url),
    },
  };
}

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
    <html lang="id" suppressHydrationWarning>
      <head>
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
        <SmoothScrollRoot />
        <JsonLd data={organizationJsonLd()} />
        <a className="gr-skip" href="#main">
          Lewati ke konten utama
        </a>
        <Header />
        <main id="main">
          <PublicRouteMotion>{children}</PublicRouteMotion>
        </main>
        <Footer />
        <WhatsAppFab />
        <Announcements />
      </body>
    </html>
  );
}
