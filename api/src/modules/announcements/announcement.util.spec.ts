import { BadRequestException } from '@nestjs/common';
import {
  isImageOnly,
  isPopup,
  liveWhere,
  parseWindow,
  safeLinkUrl,
  textOrNull,
} from './announcement.util';

describe('announcement.util', () => {
  it('menerima jalur internal dan https, menolak yang lain', () => {
    expect(safeLinkUrl('/produk')).toBe('/produk');
    expect(safeLinkUrl(' https://contoh.id/info ')).toBe(
      'https://contoh.id/info',
    );
    expect(safeLinkUrl('')).toBeNull();
    expect(safeLinkUrl(null)).toBeNull();
    for (const bad of [
      'http://contoh.id',
      '//contoh.id',
      'javascript:alert(1)',
      'data:text/html,x',
      '/a\\b',
      'contoh.id',
    ]) {
      expect(() => safeLinkUrl(bad)).toThrow(BadRequestException);
    }
  });

  it('teks kosong menjadi null', () => {
    expect(textOrNull('   ')).toBeNull();
    expect(textOrNull(undefined)).toBeNull();
    expect(textOrNull(' halo ')).toBe('halo');
  });

  it('kritis selalu pop-up, tingkat lain mengikuti pilihan', () => {
    expect(isPopup('CRITICAL', false)).toBe(true);
    expect(isPopup('IMPORTANT', false)).toBe(false);
    expect(isPopup('INFO', true)).toBe(true);
  });

  it('mode gambar saja butuh gambar dan tidak berlaku untuk kritis', () => {
    expect(isImageOnly('INFO', true, true)).toBe(true);
    expect(isImageOnly('INFO', true, false)).toBe(false);
    expect(isImageOnly('INFO', false, true)).toBe(false);
    expect(isImageOnly('CRITICAL', true, true)).toBe(false);
  });

  it('filter tayang memakai jendela waktu dan status aktif', () => {
    const now = new Date('2026-12-28T00:00:00Z');
    const where = liveWhere(now);
    expect(where.isActive).toBe(true);
    expect(where.AND[0].OR).toEqual([
      { startsAt: null },
      { startsAt: { lte: now } },
    ]);
    expect(where.AND[1].OR).toEqual([
      { endsAt: null },
      { endsAt: { gt: now } },
    ]);
  });

  it('jendela waktu: berakhir harus setelah mulai', () => {
    expect(parseWindow(null, null)).toEqual({ startsAt: null, endsAt: null });
    expect(() =>
      parseWindow('2026-12-28T10:00:00Z', '2026-12-28T10:00:00Z'),
    ).toThrow(BadRequestException);
    expect(() => parseWindow('bukan-tanggal', null)).toThrow(
      BadRequestException,
    );
    const ok = parseWindow('2026-12-28T10:00:00Z', '2026-12-29T10:00:00Z');
    expect(ok.endsAt!.getTime()).toBeGreaterThan(ok.startsAt!.getTime());
  });
});
