import { useEffect, useRef, useState } from 'react';

const PREFIX = 'gr_cms_draft_';
const JEDA = 3000;

export type DraftTersimpan<T> = {
  data: T;
  waktu: number;
};

export function useAutosave<T extends object>(
  kunci: string,
  data: T,
  aktif: boolean,
) {
  const [terakhirSimpan, setTerakhirSimpan] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!aktif) return;

    if (timer.current) clearTimeout(timer.current);

    timer.current = setTimeout(() => {
      try {
        const isi: DraftTersimpan<T> = { data, waktu: Date.now() };
        localStorage.setItem(PREFIX + kunci, JSON.stringify(isi));
        setTerakhirSimpan(new Date());
      } catch {
        // Kuota localStorage penuh — abaikan, ini fitur pendamping
      }
    }, JEDA);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [kunci, data, aktif]);

  return { terakhirSimpan };
}

export function ambilDraft<T>(kunci: string): DraftTersimpan<T> | null {
  try {
    const isi = localStorage.getItem(PREFIX + kunci);
    return isi ? (JSON.parse(isi) as DraftTersimpan<T>) : null;
  } catch {
    return null;
  }
}

export function hapusDraft(kunci: string) {
  localStorage.removeItem(PREFIX + kunci);
}

export function bersihkanDraftLama(maksHari = 7) {
  const batas = Date.now() - maksHari * 24 * 60 * 60 * 1000;

  for (let i = localStorage.length - 1; i >= 0; i -= 1) {
    const kunci = localStorage.key(i);

    if (!kunci?.startsWith(PREFIX)) continue;

    try {
      const isi = JSON.parse(localStorage.getItem(kunci) ?? '{}');
      if (isi.waktu && isi.waktu < batas) localStorage.removeItem(kunci);
    } catch {
      localStorage.removeItem(kunci);
    }
  }
}

export function useBeforeUnload(adaPerubahan: boolean) {
  useEffect(() => {
    if (!adaPerubahan) return;

    function handler(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = '';
    }

    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [adaPerubahan]);
}