import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FaWhatsapp } from "react-icons/fa";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001",
  ),
  title: {
    default: "BPR Gunung Rizki Pusaka Utama",
    template: "%s | BPR Gunung Rizki",
  },
  description:
    "Bank Perkreditan Rakyat yang melayani tabungan, deposito, dan kredit untuk masyarakat dan pelaku usaha.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className={`${jakarta.className} bg-white text-slate-800`}>
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-sky-700 focus:px-4 focus:py-2 focus:text-white"
        >
          Lewati ke konten utama
        </a>
        <Header />

        <main id="konten" className="min-h-[60vh]">
          {children}
        </main>

        <a
          href="https://wa.me/62XXXXXXXXXX"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hubungi kami via WhatsApp"
          className="fixed bottom-6 right-6 z-30 rounded-full bg-emerald-500 p-4 text-white shadow-lg transition hover:bg-emerald-600"
        >
          <FaWhatsapp size={26} color="#25D366" />
        </a>
        <Footer />
      </body>
    </html>
  );
}
