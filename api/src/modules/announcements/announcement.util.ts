import { BadRequestException } from '@nestjs/common';

/** Tautan pengumuman: hanya jalur internal ("/halaman") atau https. */
export function safeLinkUrl(value: string | null | undefined) {
  const url = (value ?? '').trim();
  if (!url) return null;
  const isPath = url.startsWith('/') && !url.startsWith('//');
  if ((!isPath && !/^https:\/\//i.test(url)) || url.includes('\\')) {
    throw new BadRequestException(
      'Tautan harus berupa alamat https atau jalur internal seperti /produk',
    );
  }
  return url;
}

/** Teks kosong atau spasi saja disimpan sebagai null. */
export function textOrNull(value: string | null | undefined) {
  const text = (value ?? '').trim();
  return text ? text : null;
}

/** Kritis selalu tampil sebagai pop-up; tingkat lain mengikuti pilihan editor. */
export function isPopup(level: string, showPopup: boolean) {
  return level === 'CRITICAL' || showPopup;
}

/** Pop-up hanya gambar: perlu gambar, dan tidak berlaku untuk pengumuman Kritis. */
export function isImageOnly(
  level: string,
  imageOnly: boolean,
  hasImage: boolean,
) {
  return imageOnly && hasImage && level !== 'CRITICAL';
}

/** Filter pengumuman yang sedang tayang pada waktu `now`. */
export function liveWhere(now: Date) {
  return {
    isActive: true,
    AND: [
      { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
      { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    ],
  };
}

export function parseWindow(
  startsAt: string | Date | null | undefined,
  endsAt: string | Date | null | undefined,
) {
  const start = startsAt ? new Date(startsAt) : null;
  const end = endsAt ? new Date(endsAt) : null;
  if ((start && isNaN(start.getTime())) || (end && isNaN(end.getTime()))) {
    throw new BadRequestException('Tanggal tidak valid');
  }
  if (start && end && end.getTime() <= start.getTime()) {
    throw new BadRequestException('Waktu berakhir harus setelah waktu mulai');
  }
  return { startsAt: start, endsAt: end };
}
