"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { WA_NUMBER } from "@/lib/kontak";
import s from "./WhatsAppFab.module.css";

const WA_TEXT = "Halo BPR Gunung Rizki, saya ingin bertanya tentang layanan.";
const HREF = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(WA_TEXT)}`;

type State = "idle" | "on" | "off";

/** Di beranda muncul saat lembar produk sudah naik separuh layar; di halaman lain langsung tampil. */
export default function WhatsAppFab() {
  const isHome = usePathname() === "/";
  const [state, setState] = useState<State>("idle");

  useEffect(() => {
    const want = () => !isHome || window.scrollY > window.innerHeight * 0.5 + 32;
    const sync = () =>
      setState((prev) => (want() ? "on" : prev === "on" ? "off" : prev));
    sync();
    if (!isHome) return;
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [isHome]);

  const visible = state === "on";

  // Bagi status tombol ke komponen lain (ikon lonceng pengumuman naik di atasnya).
  useEffect(() => {
    document.documentElement.dataset.waOn = state === "on" ? "1" : "0";
    return () => {
      delete document.documentElement.dataset.waOn;
    };
  }, [state]);

  return (
    <a
      className={`${s.fab} ${state === "on" ? s.on : state === "off" ? s.off : ""}`}
      href={HREF}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat WhatsApp"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
    >
      <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
        <path fill="#fff" d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2z" />
        <path fill="#25D366" d="M9.2 8.1c.3-.3.7-.3.9 0l.8 1.5c.1.3 0 .5-.2.7l-.5.5c.6 1.2 1.5 2.1 2.7 2.7l.5-.5c.2-.2.5-.3.7-.2l1.5.8c.3.2.3.6 0 .9-.5.7-1.3 1-2.1.8-2.8-.8-4.6-2.6-5.4-5.4-.2-.8.1-1.6.7-2.1z" />
      </svg>
    </a>
  );
}
