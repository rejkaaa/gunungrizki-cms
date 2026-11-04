'use client';

import { useState } from 'react';
import { Link2, Check } from 'lucide-react';

export function ShareButtons({ judul, url }: { judul: string; url: string }) {
  const [tersalin, setTersalin] = useState(false);

  const teks = encodeURIComponent(`${judul}: ${url}`);

  async function salin() {
    await navigator.clipboard.writeText(url);
    setTersalin(true);
    setTimeout(() => setTersalin(false), 2000);
  }

  return (
    <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-[#d6dcd8] pt-6">
      <span className="mr-2 text-xs text-kabut">Bagikan</span>

      <a
        href={`https://wa.me/?text=${teks}`}
        target="_blank"
        rel="noopener noreferrer"
        className="border border-[#c8d0cb] px-3 py-2 text-xs text-kabut transition-colors hover:border-oranye-tombol hover:text-oranye-tombol"
      >
        WhatsApp
      </a>

      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="border border-[#c8d0cb] px-3 py-2 text-xs text-kabut transition-colors hover:border-oranye-tombol hover:text-oranye-tombol"
      >
        Facebook
      </a>

      <button
        onClick={salin}
        className="flex items-center gap-1.5 border border-[#c8d0cb] px-3 py-2 text-xs text-kabut transition-colors hover:border-oranye-tombol hover:text-oranye-tombol"
      >
        {tersalin ? <Check size={14} /> : <Link2 size={14} />}
        {tersalin ? 'Tersalin' : 'Salin tautan'}
      </button>
    </div>
  );
}
