"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

/**
 * Transisi halus saat pindah halaman publik: isi halaman memudar masuk (≤350 ms, kelas .gr-route
 * di homepage.css). Dimatikan otomatis untuk pengguna reduced-motion (aturan CSS global).
 *
 * - TIDAK ada animasi pada pemuatan pertama, supaya tidak menunda tampilan hero (LCP).
 * - Animasi hanya berjalan saat `pathname` berubah. Tautan anchor di halaman yang sama
 *   ("/#lokasi") tidak memicunya dan tidak me-remount isi halaman.
 * - `key={pathname}` me-remount isi halaman pada tiap perpindahan rute, sehingga animasi CSS
 *   dimulai ulang dan state komponen halaman sebelumnya tidak terbawa.
 */
export default function PublicRouteMotion({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Pola "sesuaikan state saat render": mendeteksi perpindahan rute tanpa useEffect.
  const [previousPath, setPreviousPath] = useState(pathname);
  const [hasNavigated, setHasNavigated] = useState(false);
  if (pathname !== previousPath) {
    setPreviousPath(pathname);
    setHasNavigated(true);
  }

  return (
    <div key={pathname} className={hasNavigated ? "gr-route" : undefined}>
      {children}
    </div>
  );
}
