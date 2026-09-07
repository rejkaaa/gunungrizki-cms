'use client';

import { useState } from 'react';
import { Link2, Check } from 'lucide-react';

export function ShareButtons({ judul, url }: { judul: string; url: string }) {
  const [tersalin, setTersalin] = useState(false);

  const teks = encodeURIComponent(`${judul} — ${url}`);

  async function salin() {
    await navigator.clipboard.writeText(url);
    setTersalin(true);
    setTimeout(() => setTersalin(false), 2000);
  }

  return (
    <div className="mt-10 flex items-center gap-2 border-t border-slate-200 pt-6">
      <span className="text-sm text-slate-500">Bagikan:</span>

      <a
        href={`https://wa.me/?text=${teks}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-full border border-slate-300 px-4 py-1.5 text-sm text-slate-600 hover:border-emerald-400 hover:text-emerald-700"
      >
        WhatsApp
      </a>

      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-full border border-slate-300 px-4 py-1.5 text-sm text-slate-600 hover:border-sky-400 hover:text-sky-700"
      >
        Facebook
      </a>

      <button
        onClick={salin}
        className="flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-1.5 text-sm text-slate-600 hover:border-slate-400"
      >
        {tersalin ? <Check size={14} /> : <Link2 size={14} />}
        {tersalin ? 'Tersalin' : 'Salin tautan'}
      </button>
    </div>
  );
}