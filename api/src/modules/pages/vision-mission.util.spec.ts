import { describe, expect, it } from '@jest/globals';
import {
  VISION_MISSION_LIMITS,
  attachVisionMissionMedia,
  collectVisionMissionMediaIds,
  sanitizeVisionMissionProps,
} from './vision-mission.util';

describe('sanitizeVisionMissionProps', () => {
  it('menjaga isi yang sah dan memberi id pada misi tanpa id', () => {
    const out = sanitizeVisionMissionProps({
      vision: 'Bank Berkarakter dan Terpercaya',
      emphasis: 'Berkarakter, Terpercaya',
      missions: [
        { id: 'm1', title: 'Misi satu', figure: 'Rp 1 T', caption: 'Aset.' },
        { title: 'Misi dua' },
      ],
    }) as { missions: Array<{ id: string; title: string; figure: string }> };
    expect(out.missions).toHaveLength(2);
    expect(out.missions[0].id).toBe('m1');
    expect(out.missions[1].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(out.missions[1].figure).toBe('');
  });

  it('membuang karakter kontrol, meratakan baris baru, dan memotong ke batas', () => {
    const out = sanitizeVisionMissionProps({
      vision: 'Satu\u0000\ndua ' + 'x'.repeat(500),
      missions: [],
    }) as { vision: string };
    expect(out.vision).not.toMatch(/[\u0000\n]/);
    expect(out.vision.length).toBeLessThanOrEqual(VISION_MISSION_LIMITS.vision);
  });

  it('membatasi jumlah misi, mengganti id ganda, dan mengabaikan data rusak', () => {
    const many = Array.from({ length: 20 }, () => ({ id: 'sama', title: 'x' }));
    const out = sanitizeVisionMissionProps({ missions: [...many, null, 3] }) as {
      missions: Array<{ id: string }>;
    };
    expect(out.missions).toHaveLength(VISION_MISSION_LIMITS.missions);
    expect(new Set(out.missions.map((m) => m.id)).size).toBe(out.missions.length);
    expect(sanitizeVisionMissionProps('bukan objek')).toEqual({
      vision: '',
      emphasis: '',
      missions: [],
    });
  });

  it('mengumpulkan id media, membuang objek media sisipan, dan mengisinya ulang', () => {
    const out = sanitizeVisionMissionProps({
      missions: [
        { id: 'a', title: 'x', mediaId: 'med-1', alt: 'Foto kantor', media: { x: 1 } },
        { id: 'b', title: 'y', alt: 'tanpa foto' },
      ],
    }) as { missions: Array<Record<string, unknown>> };
    expect(out.missions[0]).toMatchObject({ mediaId: 'med-1', alt: 'Foto kantor' });
    expect(out.missions[0]).not.toHaveProperty('media');
    expect(out.missions[1]).not.toHaveProperty('alt');
    expect(collectVisionMissionMediaIds(out)).toEqual(['med-1']);
    const filled = attachVisionMissionMedia(out, (id) => ({ id })) as {
      missions: Array<{ media: unknown }>;
    };
    expect(filled.missions[0].media).toEqual({ id: 'med-1' });
    expect(filled.missions[1].media).toBeNull();
  });
});
